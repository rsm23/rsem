---
title: "My Windows Jellyfin setup with Tailscale"
description: "A step-by-step guide to hosting Jellyfin on Windows, connecting away from home, sharing access, and setting up a domain."
---

My Jellyfin server runs on a separate Windows PC. It scans the media folders and serves the library to my TVs and other devices. Tailscale gives my devices a route back to the PC across networks. The PC also runs a separate service for Jellyfin’s remote HTTPS endpoint.

The setup starts with a working Jellyfin library on the PC. From there you can use the private Tailscale hostname for yourself and invited guests. If a remote client needs regular web access without a Tailscale client, you can configure a public domain and an HTTPS reverse proxy. The Caddy example below shows how to build that second route.

Every value in angle brackets is a placeholder. Substitute your own values before running a command or saving a configuration. The port numbers shown are standard defaults.

## 1. Install Jellyfin Server on Windows

1. Download the Windows **Jellyfin Server** installer from the Jellyfin project and run it on the machine that stores or can read your media.
2. For a dedicated PC, select **Install as a Service** and choose the **Network Service** account. Leave the start-after-install box unchecked while you configure permissions. Grant that service account **Modify** access to Jellyfin’s data folder and **Read & execute** access to the media folders. It also needs to be able to traverse the parent folders. If a library is empty after setup, check permissions from the service account’s perspective.
3. Open Windows **Services**, find **Jellyfin Server**, and set its startup type to **Automatic**. Start the service. If the installer is using its default HTTP port, form the local address as `http://<WINDOWS_LOOPBACK_IP>:8096`. Use the PC’s IPv4 loopback address for `<WINDOWS_LOOPBACK_IP>`. Call the resulting address `<LOCAL_JELLYFIN_BASE_URL>` throughout this guide.
4. Open that address in a browser on the PC. In the setup wizard, create a dedicated administrator account and add your media folders as libraries. Use the **Movies** or **Shows** library type where it matches your files. For series, show and season folders with episode names such as `S01E01` help Jellyfin match metadata.
5. In **Dashboard → Networking**, enable remote connections for the remote route you’ll use and leave automatic router port mapping disabled. Jellyfin’s **Local Networks** setting controls which clients it considers local. Keep remote permissions enabled for the viewing accounts that need them and use **Known Proxies** when requests come through a reverse proxy.
6. Wait for the library scan, then play one item on the Windows PC. If devices on your home LAN will connect directly to Jellyfin, allow TCP `8096` in Windows Firewall for your trusted LAN scope. Those clients use `http://<WINDOWS_LAN_IP>:8096`. The two HTTPS routes below forward to Jellyfin on the same PC and can use the loopback address.

I check the local service before touching DNS or the router. This should return `200` after substituting the base URL without a trailing slash.

```powershell
(Invoke-WebRequest -Uri '<LOCAL_JELLYFIN_BASE_URL>/health').StatusCode
```

## 2. Connect the PC to Tailscale

1. Install Tailscale on Windows. From the system tray icon, select **Log in** and authenticate. Confirm the PC appears online on the **Machines** page of the Tailscale admin console.
2. In the Windows tray menu, choose **Preferences → Run unattended** if the PC needs to stay connected after you sign out or restart it. Keep the PC awake when people need to watch. Test after a reboot, before signing back in to Windows.
3. Install Tailscale on a second device and sign into the same tailnet. For someone else’s device, follow the sharing steps below. Leave Tailscale connected while watching remotely.
4. Find the Windows PC’s Tailscale address or full MagicDNS hostname on the **Machines** page. Use that value for `<WINDOWS_TAILNET_HOST_OR_IP>`.

On the Windows PC, these commands show whether Tailscale is connected without printing its network addresses.

```powershell
$status = tailscale status --json | ConvertFrom-Json
$status.BackendState
$status.Self.Online
```

From a second device that has the Tailscale CLI, check the route to the PC.

```text
tailscale ping "<WINDOWS_TAILNET_HOST_OR_IP>"
```

## 3. Set up a private domain and HTTPS

Tailscale can give the PC a full MagicDNS hostname and serve Jellyfin over HTTPS at that hostname. This route needs no domain purchase or router port forwarding. The client must be connected to Tailscale with permission to reach the PC.

1. In the Tailscale admin console, open **DNS**, enable **MagicDNS**, then enable **HTTPS Certificates**. Choose a generic machine name before obtaining the certificate. Public certificate transparency logs record the full certificate hostname even though access to the service stays private.
2. On the Windows PC, point **Tailscale Serve** at the local Jellyfin base URL. Review any existing Serve configuration first, especially if this PC already hosts another service.

   ```powershell
   tailscale serve status
   tailscale serve --bg --https=443 '<LOCAL_JELLYFIN_BASE_URL>'
   tailscale serve status
   ```

3. Add the loopback IP used by the local proxy to Jellyfin’s **Dashboard → Networking → Known Proxies** so Jellyfin can interpret forwarded client addresses. Keep the trusted proxy list limited to the addresses of your actual proxies. Apply the networking changes and restart Jellyfin if prompted.
4. Copy the full HTTPS address printed by Serve. In the Jellyfin app on your phone or laptop, add that address as the server and sign in with a Jellyfin viewing account. The address takes the form `https://<FULL_TAILNET_HOSTNAME>`. Use the full certificate hostname in the app, including when someone connects from another tailnet.

Test on a phone with Wi-Fi off and mobile data on. Connect Tailscale, open the exact server address in the app, sign in, and play a video. Then disconnect Tailscale and try the same private address in a fresh browser tab. It should be unreachable until you reconnect.

## 4. Share access with someone outside your network

Set up the two permissions independently. Tailscale lets the person reach the Windows machine. Jellyfin controls which libraries they can watch.

1. In Jellyfin, open **Dashboard → Users** and create a separate account for the person. Give it a unique password, leave administration disabled, and choose the libraries it can access. Allow remote access for that account if your Jellyfin network settings classify its connection as remote.
2. In the Tailscale admin console, open **Machines**, select the Jellyfin PC, and choose **Share**. Send an individual invitation to the guest privately. The guest installs Tailscale, signs in to their own account, and accepts the share while signed into that account.
3. Review both tailnets’ access policies if the machine appears but the HTTPS connection fails. A rule in your existing Tailscale `grants` list can give that guest access to TCP `443` on this specific PC.

   ```json
   {
     "src": ["<GUEST_TAILSCALE_EMAIL>"],
     "dst": ["<WINDOWS_TAILNET_IP>"],
     "ip": ["tcp:443"]
   }
   ```

   This is one entry in the policy, so keep the rules your own devices need. Tailscale grants are additive. Review any broader rule that already lets the guest reach additional ports on the shared machine.

4. Send the guest the full private Jellyfin HTTPS address and their separate Jellyfin credentials. Have them test from their own connection. If access ends, revoke the Tailscale share and disable their Jellyfin account.

A supported TV can run Tailscale and Jellyfin together. For a TV with only a Jellyfin client, a supported streaming device with both apps is another way to use private access.

## 5. Set up a custom public domain for Jellyfin

Use this route if the remote client needs to reach Jellyfin without Tailscale. It makes the **Jellyfin sign-in page publicly reachable**. Use strong, unique passwords and separate viewing accounts, and keep Windows, Jellyfin, and the proxy updated.

The example assumes you control a domain and have a reachable public IPv4 address. If your ISP uses carrier-grade NAT, use the Tailscale route unless you can arrange a reachable address. If an HTTPS service already runs on the PC, check which ports and addresses it listens on before starting Caddy. Reuse an existing reverse proxy when it can serve the new hostname.

### DNS and router

1. Reserve an address for the Windows PC in the router’s DHCP settings. This gives it a stable `<WINDOWS_LAN_IP>` for port forwarding.
2. In the DNS provider for your domain, add an **A** record for the label `<MEDIA_SUBDOMAIN_LABEL>`, with the value `<HOME_PUBLIC_IPV4>`. The resulting name is `<JELLYFIN_CUSTOM_HOSTNAME>`. An **AAAA** record is optional. Add one only if the IPv6 address reliably reaches the proxy and your IPv6 firewall allows the intended inbound ports.
3. Forward TCP `80` and `443` on the router to the same ports on `<WINDOWS_LAN_IP>`. Allow inbound TCP `80` and `443` for the reverse proxy in Windows Firewall. Keep Jellyfin’s backend port, TCP `8096`, off the public port-forward list. Caddy uses the web ports for HTTPS and certificate issuance.
4. If the home public IP changes, use a dynamic DNS updater supported by your DNS provider, or update the A record when the IP changes. From a Windows device outside your home network, verify that this returns the public IPv4 address you configured.

   ```powershell
   Resolve-DnsName '<JELLYFIN_CUSTOM_HOSTNAME>' -Type A
   ```

### Configure Caddy on the Windows PC

Put the Caddy executable and a file named `Caddyfile` in a dedicated directory. This example uses `C:\JellyfinProxy` as a sample directory. In the Caddyfile, add the hostname alone on the first line and point the reverse proxy at Jellyfin’s local listener.

```caddyfile
<JELLYFIN_CUSTOM_HOSTNAME> {
    reverse_proxy <WINDOWS_LOOPBACK_IP>:8096
}
```

In Jellyfin, verify that **Known Proxies** includes the loopback IP used by Caddy and that the users who need remote access have it enabled. Verify your substituted Caddyfile from PowerShell.

```powershell
& 'C:\JellyfinProxy\caddy.exe' validate --config 'C:\JellyfinProxy\Caddyfile' --adapter caddyfile
```

To keep Caddy running through sign-outs and reboots, open an elevated PowerShell window and create the service. The command below uses the example directory, which has no spaces. Run the creation command once. Give the service account access to the configuration and a writable, persistent data directory so it can retain TLS certificate data.

```powershell
sc.exe create JellyfinHttpsProxy start= auto binPath= "C:\JellyfinProxy\caddy.exe run --config C:\JellyfinProxy\Caddyfile --adapter caddyfile"
sc.exe start JellyfinHttpsProxy
```

Once public DNS and the network rules are in place, Caddy can issue and renew the certificate automatically. Test `https://<JELLYFIN_CUSTOM_HOSTNAME>` from mobile data with Tailscale disconnected. Verify the certificate is valid for the custom hostname, sign in as a regular viewer, and play a video. People using this route need the custom HTTPS address and their own Jellyfin credentials.

## 6. Troubleshoot one layer at a time

| What you see | Where to check |
| --- | --- |
| The local health check fails | Jellyfin service status, configured HTTP port, and server logs |
| The PC disappears after you sign out | Tailscale’s unattended setting, Windows sleep, and device sign-in |
| Tailscale reaches the PC but the app cannot connect | Serve status, the full HTTPS hostname, tailnet grants, and Jellyfin remote access permissions |
| The custom domain fails away from home | A and AAAA records, the router’s public reachability, forwarded ports, Windows Firewall, and the Caddy service logs |
| The app signs in but one file buffers | Jellyfin’s playback method, client format support, and home upload speed |

I ran into that last case with a 4K HDR movie on an LG TV. Jellyfin kept restarting while remuxing it into HLS segments, while Plex used Direct Play for the same file on the same TV. Direct Play sends the original file. Remuxing repackages the streams for the player, and video transcoding re-encodes the video. Now I check the playback method in Jellyfin’s dashboard and compare the same file on a second client before changing the network.
