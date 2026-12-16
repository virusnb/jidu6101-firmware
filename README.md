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
- 5G: HE80 max. 160MHz verdict (test matrix on OpenWrt 25.12.6):
  - The driver advertises full 160MHz capability (VHT caps 0x339b79f6,
    "Supported Channel Width: 160 MHz", HE160/5GHz RX+TX MCS sets).
  - All valid 160MHz center channels (50, 114, 163) fail identically at
    `hostapd.add_iface` for both HE160 and VHT160 - the failure is instant,
    before any DFS CAC starts.
  - Root cause: the Arcadyan factory calibration data (EEPROM in the Factory
    partition) contains no 160MHz gain tables. Silicon (MT7986A/MT7976) and
    driver support it; the product was never calibrated for it. No UCI/config
    patch can override calibration.
  - Exotic workaround (not included): transplanting a generic 160MHz-calibrated
    MT7976 EEPROM blob - high brick/overheating risk, not for production.
- Tx power: 30 dBm both bands is the driver's OTP ceiling; a regdom sweep
  (US/00/BO/IN) confirmed IN already delivers the maximum.
- Re-test 160MHz any time after future driver/caldata work:
  `/usr/bin/wifi160` (attempts DFS CAC properly, auto-reverts, logs evidence).
