# Tino Kit — All-in-One 100% Client-Side Toolkit (TH / EN)

ศูนย์รวมเครื่องมือจัดการข้อมูล นักพัฒนา ข้อความ ยูทิลิตี้ และความปลอดภัย **368+ เครื่องมือพร้อมใช้งานจริง** ในโครงสร้าง **13 หมวดหมู่** ประมวลผลบนเบราว์เซอร์ 100% (ไม่มีการอัปโหลดไฟล์ขึ้นเซิร์ฟเวอร์) พร้อมสลับภาษา **ไทย (TH) / อังกฤษ (EN)** และธีม **มืด / สว่าง / ตามระบบ**

## ฟีเจอร์หลัก (Key Features)

- **100% Client-Side Privacy**: ประมวลผลทั้งหมดในเบราว์เซอร์ด้วย JavaScript, Web Crypto API (AES-256-GCM, PBKDF2, SHA, HMAC, RSA/ECDSA), Canvas และ Web Audio API
- **Home Dashboard & Universal Drop (`/`)**: ลากวางไฟล์หรือกด `Ctrl+V` วางข้อความ (`JSON`, `CSV`, `JWT`, `URL`, `cURL`, `SQL`, `YAML`, `Markdown`, `Image`, `PDF`, `Binary`) เพื่อวิเคราะห์ชนิดและแนะนำเครื่องมืออัตโนมัติ
- **368 เครื่องมือพร้อมใช้ใน 5 หมวดหลัก** + Roadmap Preview แปลไทย/อังกฤษครบอีก 8 หมวด:
  - **Data (`/data`)**: 38 เครื่องมือ (JSON Studio/Formatter/Validator/Path/Diff/TS, CSV Studio/Cleaner/Charts, YAML, SQL, Statistics, Mock Data)
  - **Developer (`/developer`)**: 134 เครื่องมือ (Regex, Encodings, Formatters, HTTP Client, cURL Converter, Subnet/CIDR/IPv6/chmod, Git/SemVer/Cron, Sandboxed HTML/CSS/JS Playgrounds, Color/WCAG/OG Image)
  - **Text (`/text`)**: 69 เครื่องมือ (Markdown Editor/PDF, Counters, Case Converters, Cleaners, Diff, Extractors, Unicode Fancy Fonts, ASCII Art)
  - **Utilities (`/utilities`)**: 91 เครื่องมือ (Unit Converters, Scientific Calculator, Finance, Date & Time พ.ศ., QR & Barcode, Timers, Random, Thai Baht Amount-in-Words, CSS, Web Audio)
  - **Security (`/security`)**: 36 เครื่องมือ (Passwords/Passphrases, AES-256-GCM Text & File Encrypt/Decrypt, SHA/HMAC, JWT Sign/Decode, 2FA TOTP + QR, RSA/ECDSA Key Pairs, PII Redactor, URL Cleaner, EXIF/PDF Privacy)
- **Global Shell & PWA**: หน้า `/recent`, `/favorites`, `/settings`, `/privacy`, ค้นหาด่วน `Ctrl+K`, คีย์ลัด `Shift+?`, แถบสถานะล่าง, เมนูเครื่องมือที่เกี่ยวข้อง (`Related`), และ PWA Manifest (`/manifest.webmanifest`)
- **Zero-Dependency Update Tracker**: ตรวจสอบเครื่องมือใหม่จากต้นทางด้วยคำสั่งเดียวโดยไม่พึ่งไลบรารีเสริม

## การติดตั้งและใช้งาน (Getting Started)

```bash
npm install
npm run dev
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:3000`

### คำสั่งอื่นๆ (Scripts)

```bash
npm run build          # สร้าง production build
npm run start          # รัน production server
npm run lint           # ตรวจสอบ ESLint
npm run check-updates  # เช็กเครื่องมือใหม่จากต้นทางทั้ง 13 หมวด (Zero-Dependency)
```
