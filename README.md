# Custom firmware for Jio JIDU6101 (JioRouter AX6000 / MT7986A)

Custom OpenWrt 25.12.6 build with two operating modes, baked-in status LEDs,
and a modern glass dashboard served by the router itself.

## What's inside

| Feature | Detail |
|---|---|
| **Advanced mode** (default) | Full router: WAN port = DHCP WAN, firewall zones, its own DHCP server for LAN |
| **Easy mode** | Bridged AP: WAN port joined into bridge (STP on), upstream gateway serves DHCP |
| Mode switch | CLI: `/usr/bin/mode-switch easy|advanced` + buttons on the glass dashboard |
| Glass dashboard | `http://<router-ip>/` - iOS-glass style status UI (internet state, clients, leases, mode switch) |
| LuCI | Still available at `http://<router-ip>/cgi-bin/luci` |
| Status LEDs | red = uplink down, blue = up ok / no internet, green = internet ok |
| Wi-Fi | Unified SSID `HomeWifi` both bands (band steering), 2.4G ch11 HE20, 5G ch36 HE80, WPA3 mixed |
| Root password | `admin` (change it after first login!) |
| Timezone | Asia/Kolkata |

## Flashing

From stock Jio firmware: use the `idu-unlock` flow (SSH unlock + official
factory.ubi), then flash this repo's sysupgrade via
`fwflash.ps1 --image <this sysupgrade.bin> --image-sha256 <hash>` or plain
`sysupgrade -n` if the unit already runs OpenWrt.

## Build

Push to `main` or run the workflow manually on GitHub Actions; the built
`.bin` files appear in the run's artifacts.

## Wi-Fi hardware limits (measured on this hardware, not assumed)

- 2.4G: HE20 only - HE40/HT40 refused by driver even with noscan
- 5G: HE80 max - HE160 attempts on DFS center channels (50/106) fail at
  `hostapd.add_iface` because the Arcadyan factory calibration data (EEPROM)
  contains no 160MHz gain tables. The MT7986A/MT7976 *silicon* supports
  160MHz, but this product was never calibrated for it.
- Tx power: 30 dBm both bands is the driver's OTP ceiling; a regdom sweep
  (US/00/BO/IN) confirmed IN already delivers the maximum.
- Re-test 160MHz any time after future driver/caldata work:
  `/usr/bin/wifi160` (attempts DFS CAC properly, auto-reverts, logs evidence).
