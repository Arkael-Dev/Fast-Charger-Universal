<div align="center">

<img src="main/docs/Banner.jpg" width="100%" alt="Fast Charger Universal Banner"/>

# Fast Charger Universal

Modul fast charging universal untuk semua device root (Magisk / KernelSU / APatch), dengan thermal guard anti panas dan Arkael AI tertanam di WebUI.

![Android](https://img.shields.io/badge/Android-8%2B-brightgreen?style=for-the-badge&logo=android)
![Magisk](https://img.shields.io/badge/Magisk-Supported-blue?style=for-the-badge)
![KernelSU](https://img.shields.io/badge/KernelSU-Supported-blue?style=for-the-badge)
![APatch](https://img.shields.io/badge/APatch-Supported-blue?style=for-the-badge)
![Root](https://img.shields.io/badge/Root-Required-red?style=for-the-badge)

</div>

---

## Fitur

- **Thermal guard anti panas** — arus diturunkan bertahap mengikuti suhu baterai:
  - Di bawah 35°C: arus penuh perangkat
  - 35°C: maks 4A
  - 40°C: maks 3A
  - 43°C: maks 2A
  - 46°C ke atas: maks 1A
  - Baterai di atas 90%: maks 2A, di 100% pengisian dihentikan
- Arus tidak pernah dipaksa di atas batas kernel perangkat
- Node universal `power_supply` + Snapdragon/QCOM + MediaTek (yang ada di device)
- **Arkael AI tertanam di WebUI** — analisa pengisian daya (suhu, arus, tegangan, persen baterai) dan chat tanya jawab langsung di modul, tanpa membuka web
- WebUI monitor realtime: persen baterai, arus, tegangan, suhu, daya, info device
- Tampilan WebUI responsif, pas di layar HP
- Notifikasi saat fast charging aktif dan baterai penuh
- Service otomatis jalan setelah boot

## Instalasi

1. Download zip terbaru dari halaman [Releases](https://github.com/Arkael-Dev/Fast-Charger-Universal/releases)
2. Flash lewat Magisk / KernelSU / APatch
3. Reboot
4. Buka WebUI modul untuk monitor dan Arkael AI

## Rilis

Setiap tag versi (`v*`) otomatis dibangun dan diterbitkan oleh GitHub Actions sebagai zip modul di halaman Releases.

## Catatan

- Butuh root. Node sysfs yang tidak ada di device dilewati dengan aman.
- Kecepatan ngecas tetap dibatasi charger, kabel, dan batas kernel perangkat. Modul ini menjaga suhu tetap aman, bukan memaksa arus di luar kemampuan hardware.

---

Developer: [@arqzey](https://github.com/Arkael-Dev)
