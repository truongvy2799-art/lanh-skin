# Hướng dẫn đưa LÀNH SKIN lên Hosting & Gắn tên miền riêng

> **Lưu ý quan trọng:** Website LÀNH SKIN dùng **Node.js + Express + SQLite + thư mục `uploads/`**.  
> Vì vậy **không dùng** host tĩnh thuần (như GitHub Pages), mà cần host chạy được Node.js và có **ổ đĩa lưu trữ bền vững (Persistent Disk / Volume)** để giữ dữ liệu đơn hàng, sản phẩm và hình ảnh không bị mất khi khởi động lại.

---

## Cách 1: Dùng Hosting quản lý sẵn (Dễ nhất — Railway / Render)

### Bước 1: Đưa code lên GitHub
1. Tạo 1 repository mới (Private) trên https://github.com.
2. Đẩy toàn bộ thư mục `d:\web digital` lên repo (không đẩy `node_modules` và `.env`).

### Bước 2: Tạo Hosting Node.js
- **Railway (rất dễ dùng với SQLite + Volume):**
  1. Đăng nhập https://railway.app bằng GitHub → **New Project → Deploy from GitHub Repo**.
  2. Railway tự nhận `Dockerfile` hoặc `package.json`.
  3. Vào **Variables** thêm:
     - `NODE_ENV=production`
     - `AUTH_SECRET=<chuỗi bí mật dài ít nhất 32 ký tự>`
     - `CORS_ORIGIN=https://lanhskin.vn,https://www.lanhskin.vn`
  4. Vào **Volumes** gắn 2 volume (hoặc 1 volume cho dữ liệu) để giữ `database/` và `uploads/` khi redeploy.
- **Render (dùng sẵn file `render.yaml`):**
  1. Đăng nhập https://render.com → **New → Blueprint** → chọn repo GitHub.
  2. File `render.yaml` sẽ tự cấu hình Node.js + healthcheck `/api/health` + `AUTH_SECRET`.

### Bước 3: Mua & Gắn tên miền riêng (VD: `lanhskin.vn` hoặc `lanhskin.com`)
1. Mua tên miền tại **Mắt Bão**, **Tenten**, **PA Việt Nam**, **Porkbun** hoặc **Cloudflare Registrar**.
2. Trong trang Hosting (Railway/Render) → **Settings → Custom Domains** → nhập `lanhskin.vn` và `www.lanhskin.vn`.
3. Hosting sẽ cấp bản ghi DNS — bạn vào trang quản lý tên miền thêm đúng:
   - Bản ghi **`CNAME`** cho `www` trỏ về địa chỉ hosting cấp.
   - Bản ghi **`A`** (hoặc **`ALIAS/CNAME`** nếu dùng Cloudflare) cho `@` trỏ về IP/domain hosting cấp.
4. Chờ DNS cập nhật (5 phút – 24 giờ), hosting tự cấp **SSL HTTPS miễn phí** (`https://lanhskin.vn`).

---

## Cách 2: Dùng VPS (Kiểm soát toàn bộ — DigitalOcean / Vultr / AZDIGI / Vietnix)

1. Thuê VPS Ubuntu 22.04/24.04 (tối thiểu 1 vCPU, 1GB RAM).
2. Cài Node.js 22, PM2 và Nginx:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs nginx certbot python3-certbot-nginx
   sudo npm install -g pm2
   ```
3. Tải code lên `/var/www/lanhskin`, tạo file `.env` từ `.env.example`, chạy:
   ```bash
   cd /var/www/lanhskin
   npm install --omit=dev
   pm2 start backend/server.js --name lanhskin
   pm2 save
   pm2 startup
   ```
4. Copy file `nginx.conf.example` vào `/etc/nginx/sites-available/lanhskin`, sửa `lanhskin.vn` thành tên miền thật, kích hoạt và cấp SSL:
   ```bash
   sudo ln -s /etc/nginx/sites-available/lanhskin /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d lanhskin.vn -d www.lanhskin.vn
   ```

---

## Checklist bảo mật trước khi mở bán thật
- [ ] Đăng nhập `/admin/login.html` và **đổi mật khẩu Admin mặc định** (`Admin@123`).
- [ ] Đặt biến môi trường `AUTH_SECRET` ngẫu nhiên dài ≥ 32 ký tự.
- [ ] Bật sao lưu định kỳ thư mục `database/` và `uploads/`.
- [ ] Cập nhật thông tin chuyển khoản ngân hàng thật trong `public/js/checkout.js`.
