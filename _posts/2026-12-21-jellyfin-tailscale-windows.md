---
title: "My Windows Jellyfin setup with Tailscale"
description: "How I run Jellyfin as a Windows service and reach it outside my home through Tailscale Funnel and a separate Caddy HTTPS address."
---

I run Jellyfin directly on a Windows PC. Away from home I can use its Tailscale hostname or a separate hostname on my own domain. Both HTTPS addresses reach the same Jellyfin server. Tailscale Funnel handles the first address, and a Caddy service on the PC handles the second.

| Address | What happens when I connect |
| --- | --- |
| `http://<LOOPBACK_IP>:8096` | On the Windows PC, the connection goes straight to Jellyfin over loopback. |
| `http://<WINDOWS_TAILNET_IP>:8096` | An allowed Tailscale device can connect directly to Jellyfin over the tailnet. |
| `https://<WINDOWS_MAGICDNS_HOSTNAME>` | Tailscale terminates HTTPS on port `443` and proxies to Jellyfin over loopback. Funnel also makes this address reachable from the public internet. |
| `https://<JELLYFIN_CUSTOM_HOSTNAME>` | Caddy terminates HTTPS on the PC’s LAN address on port `443` and proxies to Jellyfin over loopback. |

## Install Jellyfin on Windows

The PC has three services that start automatically. `JellyfinServer` runs Jellyfin through NSSM, `Tailscale` keeps the PC connected in unattended mode, and `JellyfinRemoteHTTPS` runs Caddy through NSSM. You can check all three in Windows **Services**. The PC must stay awake and online for remote playback.

1. In the Jellyfin Server installer, choose **Install as a Service**. Give the Windows service account access to the Jellyfin data directory and read access to the media folders and their parent directories.
2. On the PC, open `http://<LOOPBACK_IP>:8096`, where `<LOOPBACK_IP>` is the Windows IPv4 loopback address. Create a Jellyfin administrator, add your media folders as libraries, and play a file locally. Playback here verifies that the service can read the library before you set up remote access.
3. In **Dashboard → Networking**, enable remote connections. My server listens on IPv4 TCP `8096` and has Jellyfin’s built-in HTTPS disabled because Tailscale and Caddy each handle TLS for their own hostname. The Jellyfin base URL is empty, so both HTTPS routes serve Jellyfin at the root.
4. Under **Known Proxies**, my Jellyfin setup includes the IPv4 and IPv6 loopback addresses. Those entries let Jellyfin trust forwarded headers from the local reverse proxies when it determines whether a request is remote. Keep that list scoped to proxies you control.

## Configure Tailscale and the Funnel hostname

1. Install Tailscale on the Windows server, sign in, and enable **Run unattended** in the Windows tray menu. Install Tailscale on the devices that should have direct tailnet access.
2. In the Tailscale admin console, enable **MagicDNS** and **HTTPS Certificates** under **DNS**. In **Machines**, find the Windows PC and copy its full DNS name for `<WINDOWS_MAGICDNS_HOSTNAME>`. Its Tailscale IP supplies `<WINDOWS_TAILNET_IP>`.
3. With Tailscale connected on a second device, open `http://<WINDOWS_TAILNET_IP>:8096/health`. The tailnet access policy must allow that device to reach the Windows PC on TCP `8096`.
4. To reproduce my HTTPS route, run the following in an elevated PowerShell on the server after substituting its loopback address. Follow the Tailscale approval prompt if Funnel is being enabled for the first time.

```powershell
tailscale funnel --bg --https=443 "http://<LOOPBACK_IP>:8096"
tailscale funnel status
```

My active Funnel has a root route on port `443` pointing to Jellyfin’s loopback HTTP address on port `8096`. The background setting lets Tailscale restore it after a restart. Tailscale obtains and renews the Let’s Encrypt certificate for this hostname. Funnel relays handle public reachability for this route, so the setup needs no router port forward for Funnel.

When I checked, the full Tailscale hostname resolved through both MagicDNS and public DNS. Both paths returned a valid certificate and reached the same Jellyfin server. Funnel permits anyone to reach the Jellyfin sign-in page from the internet. Viewing still requires a Jellyfin account.

## Configure the custom hostname and Caddy

The custom hostname has its own public IPv4 DNS record. On Windows, Caddy listens on TCP `443` on the PC’s LAN IP. Tailscale listens on the PC’s Tailscale addresses on that same port. I verified the custom hostname over the LAN binding and using its public DNS address. Both reached Jellyfin. I did not inspect the gateway configuration.

1. Give the PC a stable LAN address and set the custom hostname’s public DNS **A** record to the public IPv4 address that will receive HTTPS. On a conventional home router, forward incoming TCP `443` to `<WINDOWS_LAN_IP>` on TCP `443`. Keep Jellyfin’s HTTP port `8096` out of the router’s public port forwards.
2. Put Caddy and its configuration in a directory the Windows service account can read. This Caddyfile reproduces my listener, proxy, and certificate settings after you substitute the placeholders.

   ```caddyfile
   {
       auto_https disable_redirects
   }

   <JELLYFIN_CUSTOM_HOSTNAME> {
       bind <WINDOWS_LAN_IP>
       tls {
           issuer acme {
               disable_http_challenge
           }
       }
       reverse_proxy http://<LOOPBACK_IP>:8096
   }
   ```

3. Use NSSM to create an automatic Windows service named `JellyfinRemoteHTTPS`. In NSSM, select the Caddy executable, set the startup directory to the Caddy directory, and use `run --config "<CADDYFILE_PATH>" --adapter caddyfile` as the arguments. My service sets `XDG_DATA_HOME` and `XDG_CONFIG_HOME` to persistent directories. Give the service account write access there so Caddy can keep its configuration and certificate state across restarts.
4. In Windows Firewall, allow inbound TCP `443` for the Caddy executable on the LAN address. The PC has that rule and a separate inbound TCP `8096` rule for connections that go straight to Jellyfin. Start Caddy, then check the custom hostname with the HTTPS tests below.

Caddy manages and renews its own Let’s Encrypt certificate for the custom hostname. It is configured to use the ACME TLS-ALPN challenge over TCP `443`. The HTTP challenge and HTTP-to-HTTPS redirects are disabled, so use the full HTTPS address in the app. Caddy uses its own certificate storage, separate from the certificate Tailscale manages for Funnel.

## Connect away from home and share access

- **From my own devices.** In the Jellyfin app, add one of the two HTTPS addresses and sign in. To test the Tailscale path, use mobile data with Tailscale connected. To test the public path, use mobile data with Tailscale disconnected. Try a video after you sign in.
- **For someone without Tailscale.** Give them either HTTPS address privately and create a separate, non-admin Jellyfin account under **Dashboard → Users**. Allow remote connections for that account and select the libraries it should see. Ask them to test from their own connection. Both public addresses return an authentication error when an unsigned-in client requests a protected Jellyfin endpoint.
- **For direct tailnet access.** In Tailscale **Machines**, share the Windows device with the guest and verify that the tailnet access policy lets their device reach TCP `8096`. They connect Tailscale and use the direct tailnet address with their own Jellyfin login. Device sharing controls the tailnet route. The Funnel HTTPS address remains publicly reachable regardless of who receives a device share.

I verified the server-wide remote-access setting and the public routes. I did not verify individual Jellyfin permissions or whether any Tailscale device shares are currently active.

## Check the connection one layer at a time

Run the loopback check on the server. Run the tailnet HTTP check on another allowed Tailscale device, then try the HTTPS checks from outside the home network.

```powershell
curl.exe --fail --silent --show-error "http://<LOOPBACK_IP>:8096/health"
curl.exe --fail --silent --show-error "http://<WINDOWS_TAILNET_IP>:8096/health"
curl.exe --fail --silent --show-error "https://<WINDOWS_MAGICDNS_HOSTNAME>/health"
curl.exe --fail --silent --show-error "https://<JELLYFIN_CUSTOM_HOSTNAME>/health"
```

Each route returned HTTP `200` with `Healthy` during my checks. If loopback fails, start with `JellyfinServer`. If only the Funnel name fails, check `tailscale funnel status`, MagicDNS, and certificate settings. If only the custom name fails, compare its public DNS record with the address receiving traffic, then check the Caddy service, inbound TCP `443`, and the certificate.

## When only one video buffers

One 4K HDR movie kept buffering on my LG TV. The Jellyfin logs showed repeated restarts while the server was remuxing it into HLS segments. Plex used Direct Play for the same file on the same TV. When the sign-in and health checks pass and a single file buffers, I check the playback method in Jellyfin’s dashboard and try the file on another client before changing network settings.
