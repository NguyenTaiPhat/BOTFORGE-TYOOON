# BOTFORGE TYCOON — AI Factory Web Game

Web game **2D Top-Down Action-Factory Tycoon** phong cách Roblox, kết hợp:
- **Thu thập tài nguyên chủ động** (Lumber / Mining Tycoon): điều khiển Robot khai thác 4 khu vực tài nguyên (Scrapyard, Plasma Grid, Quantum Quarry, Orbital Crater).
- **Xây dựng dây chuyền bằng ô nút sàn** (Roblox-style Step-to-Buy Pads): đứng lên ô phát sáng để nạp tiền mượt và mở khóa 22 công trình (Smelter, Chip Etcher, Quantum Infuser, Singularity Forge, Line B, Auto-Droppers, Energy Gates, AGI Core).
- **Tự động hóa bằng Drone AI**: 4 Harvester Drones tự động tìm mỏ, bắn laser khai thác và vận chuyển về dây chuyền tối ưu nhất.
- **Game Feel & Mini-Events**: hiệu ứng Particles, Arc Orbs, âm thanh Web Audio API tổng hợp, **Factory Overclock (x2)**, **Satellite Drop** và Radar Minimap.
- **System Reboot (Rebirth) & Persistence**: lắp ráp AGI Singularity Core, Reboot nhận **Quantum Chips** nâng cấp cây công nghệ vĩnh viễn, tự động lưu `localStorage`, tính **Offline Earnings** và Export/Import mã Save Base64.

## Cách chơi

### Chơi trực tiếp (GitHub Pages / Static Host)
Dự án dùng **Zero-Build Native ES Modules** (HTML5 Canvas 2D + JS + CSS3), chỉ cần mở qua bất kỳ static server nào hoặc bật GitHub Pages trên nhánh `main`.

### Chạy trên máy Windows (1 chạm)
Double-click file `play.bat` trong thư mục dự án (hoặc chạy `powershell -ExecutionPolicy Bypass -File .\serve.ps1`), sau đó mở `http://127.0.0.1:4173`.

## Phím điều khiển
- `WASD` / `Phím mũi tên` hoặc **Kéo chuột / Chạm màn hình**: Di chuyển Robot
- `U`: Mở Trạm Nâng Cấp Robot
- `R`: Mở System Reboot & Quantum Tech Tree
- `M`: Xem Thành tựu (Milestones)
- `Space`: Dịch chuyển nhanh về trung tâm Nhà Máy
- `Cuộn chuột`: Zoom bản đồ

## Cấu trúc mã nguồn
```text
├── index.html
├── styles.css
├── play.bat / serve.ps1
└── src/
    ├── main.js
    ├── data/          # resources.js, pads.js, upgrades.js, format.js
    ├── game/
    │   ├── Engine.js
    │   ├── Input.js
    │   ├── systems/   # PlayerSystem, ConveyorSystem, PadSystem, DroneSystem
    │   ├── render/    # Renderer, Particles
    │   ├── audio/     # SoundManager (Web Audio API)
    │   └── persistence/ # SaveManager
    └── ui/            # HUDController.js
```
