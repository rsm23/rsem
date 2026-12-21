---
title: "My Windows Jellyfin setup with Tailscale"
description: "The Windows services, private DNS name, and remote checks that make up my Jellyfin setup."
---

My Jellyfin library runs on a separate Windows PC. My devices connect to that PC through Tailscale when they’re away from home. Jellyfin answers on its usual HTTP port, and there’s an HTTPS address using the PC’s full Tailscale DNS name. I checked both addresses over the tailnet. Each returned a healthy response and identified the same Jellyfin server.

## What runs on the Windows PC

The Windows setup has three services configured for automatic startup.

| Windows service | Role |
| --- | --- |
| `JellyfinServer` | Serves the media library and the Jellyfin web app. |
| `Tailscale` | Connects the PC to the private tailnet. |
| `JellyfinRemoteHTTPS` | Separate Windows service for remote Jellyfin HTTPS. |

Jellyfin is installed directly on Windows as a service. To set up that part on another PC, choose **Install as a Service** in the Jellyfin Server installer, then open the local Jellyfin address on port `8096` and finish the setup wizard. Create an administrator account, add your media folders as libraries, and play a file locally. If a folder is missing from the wizard or an existing library stays empty, check whether the Windows account running the service can read the media folders and their parent directories.

Windows **Services** shows whether Jellyfin and Tailscale are running and their startup types. The PC must be awake and online for another device to reach the library.

## The domain and HTTPS route I use

The domain I enter in Jellyfin is the Windows PC’s full **MagicDNS** hostname. It resolves to the same Windows device on Tailscale, and the HTTPS listener presents a valid Let’s Encrypt certificate for that hostname. Use the full name in the app so it matches the certificate.

| What I’m checking | Address with placeholders |
| --- | --- |
| Jellyfin HTTP from another Tailscale device | `http://<WINDOWS_TAILNET_IP>:8096` |
| The HTTPS address used by the Jellyfin app | `https://<WINDOWS_MAGICDNS_HOSTNAME>` |
| Jellyfin directly on the Windows PC | `<LOCAL_JELLYFIN_BASE_URL>` |

To find your own values, open **Machines** in the Tailscale admin console and select your Windows PC. Its Tailscale IP supplies `<WINDOWS_TAILNET_IP>`. With MagicDNS enabled under **DNS**, copy the PC’s fully qualified name for `<WINDOWS_MAGICDNS_HOSTNAME>`. Use your local HTTP Jellyfin address for `<LOCAL_JELLYFIN_BASE_URL>`, without a trailing slash.

## Connect from outside the home network

1. Install Tailscale on the phone, laptop, or streaming device, and sign in to the account that can reach the Windows PC.
2. On the Jellyfin client, choose **Add Server**, enter `https://<WINDOWS_MAGICDNS_HOSTNAME>`, and sign in with your Jellyfin viewing account.
3. For an outside-home test, turn off Wi-Fi on a phone, leave Tailscale connected over mobile data, and play a video. This exercises the complete route from the client through Tailscale and HTTPS to Jellyfin.

Tailscale reachability and Jellyfin access are two separate permissions. For access by another person, confirm their Tailscale identity can reach the PC on TCP `443`. In **Dashboard → Users**, create a separate Jellyfin viewing account and choose the libraries it can access. Send the HTTPS address privately and test both permissions by having the guest play a video from their device.

## Check the connection one layer at a time

On the Windows PC, start with Jellyfin’s local health endpoint.

```powershell
(Invoke-WebRequest -Uri '<LOCAL_JELLYFIN_BASE_URL>/health').StatusCode
```

Check the state of Tailscale and whether the PC is online.

```powershell
$status = tailscale status --json | ConvertFrom-Json
$status.BackendState
$status.Self.Online
```

From another Tailscale device that has the CLI, check that it can reach the Windows PC.

```text
tailscale ping "<WINDOWS_MAGICDNS_HOSTNAME>"
```

From that same device, open `https://<WINDOWS_MAGICDNS_HOSTNAME>/health`. I verified that this returned HTTP `200` with a valid certificate for the hostname. If the ping succeeds but HTTPS fails, check the exact server address and the HTTPS service on the PC. If the app signs in, play a file to test the last part of the route.

## When only one video buffers

One 4K HDR movie kept buffering on my LG TV. In Jellyfin’s logs, the server repeatedly restarted while remuxing it into HLS segments. Plex used Direct Play for the same file on the same TV. I check the playback method in Jellyfin’s dashboard and compare the file on another client before changing any network settings.
