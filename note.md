# First-Person Arcade Boxing 3D

## 1. Tổng quan
- **Thể loại:** Arcade Boxing / First-Person Fighting 3D
- **Công nghệ:** HTML5, CSS3, JavaScript ES Modules, Three.js, WebGL
- **Phong cách đồ họa:** Cartoon 3D, Cel Shading (`MeshToonMaterial` 3 dải màu), Bold Black Outlines (`BackSide`), Low-poly Stylized
- **Nền tảng:** Mobile (ưu tiên 60 FPS, đa chạm) & Desktop

## 2. Tiến độ triển khai
- [x] **Giai đoạn 1:** Camera FPS, 2 cánh tay + găng boxing 3D (`PlayerArms.js`, `CameraController.js`, `AnimationController.js`)
- [x] **Giai đoạn 2:** Võ đài 3D hoàn chỉnh, dây đài, đèn sân khấu & khán giả `InstancedMesh` (`Arena.js`)
- [x] **Giai đoạn 3:** Đối thủ 3D Cel-Shaded, 4 ngoại hình/trang phục, animation & hurtbox (`Opponent.js`)
- [x] **Giai đoạn 4:** Hệ thống chiến đấu thực tế: Hit detection 3D, Health, Stamina, Combo, Crit, Guard Break, Hit Sparks (`BoxingController.js`, `CombatSystem.js`)
- [x] **Giai đoạn 5:** AI đối thủ 11 trạng thái, di chuyển quanh võ đài, combo, phòng thủ/né, phản công, Knockdown/Get Up/KO (`OpponentAI.js`)
- [x] **Giai đoạn 6:** Giao diện HUD arcade, 7 màn hình Menu, đồng hồ hiệp đấu & điều khiển đa chạm mobile (`HUD.js`, `MobileControls.js`)
- [ ] **Giai đoạn 7:** Âm thanh Web Audio (`AudioManager.js`), Slow-Motion khi K.O. & tối ưu hiệu năng Mobile cuối cùng

## 3. Kiến trúc Source Code (`src/`)
| Module | Vai trò | Trạng thái |
| :--- | :--- | :---: |
| `main.js` | Khởi tạo game & bắt lỗi runtime | Xong |
| `Game.js` | Vòng đời game, hiệp đấu & kết nối module | Xong |
| `SceneManager.js` | WebGLRenderer, ánh sáng, Cel Shading, chất lượng đồ họa | Xong |
| `CameraController.js` | Camera FPS, né đòn, rung camera, K.O. | Xong |
| `AnimationController.js` | Easing, 3 pha đòn đánh & cửa sổ va chạm | Xong |
| `PlayerArms.js` | 2 cánh tay + 4 màu găng boxing | Xong |
| `Arena.js` | Võ đài 3D, thảm logo, đèn & khán giả `InstancedMesh` | Xong |
| `Opponent.js` | Mô hình đối thủ 3D, 4 preset & hurtbox | Xong |
| `BoxingController.js` | Chỉ số người chơi (HP, Stamina, Combo, Cooldown) | Xong |
| `CombatSystem.js` | Hit detection 3D, tính sát thương, VFX Hit Sparks | Xong |
| `OpponentAI.js` | Máy trạng thái AI 11 trạng thái | Xong |
| `HUD.js` | HUD chiến đấu & 7 màn hình Menu | Xong |
| `MobileControls.js` | Điều khiển cảm ứng đa chạm (`pointerId`) | Xong |
| `AudioManager.js` | Âm thanh hiệu ứng & nhạc nền arcade | Giai đoạn 7 |

## 4. Điều khiển
- **Desktop:** `J` (Jab) • `K` (Cross) • `U` (Hook) • `I` (Uppercut) • `Space` (Đỡ) • `A/D` (Né trái/phải) • `Esc` (Tạm dừng)
- **Mobile:** Cụm trái (`Né trái`, `Đỡ`, `Né phải`) • Cụm phải (`Jab`, `Cross`, `Hook`, `Upper`)

## 5. Lệnh chạy & Git (Windows CMD)
```cmd
cd boxing-3d
python -m http.server 8000
```
Mở trình duyệt tại `http://localhost:8000` (nhấn `Ctrl + Shift + R` nếu cần xóa cache).

```cmd
git add .
git commit -m "docs: update project note.md"
```