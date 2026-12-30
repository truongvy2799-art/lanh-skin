const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');
const { hashPassword } = require('./auth');

async function seedIfEmpty() {
  // Ensure upload dirs exist (used in local mode)
  for (const dir of ['products', 'categories', 'banners', 'brand', 'blog', 'themes', 'gifts', 'misc']) {
    fs.mkdirSync(path.join(__dirname, '..', 'uploads', dir), { recursive: true });
  }

  // 1. Seed Settings (ON CONFLICT DO NOTHING so admin edits always persist!)
  const defaultSettings = {
    brand_name: 'LÀNH SKIN',
    brand_subtitle: 'BEAUTY & SKINCARE',
    slogan: 'BEAUTY BEGINS WITH HEALTHY SKIN.',
    announcement_text: 'Miễn phí vận chuyển cho đơn hàng từ 499.000đ · Nhập mã LANH10 giảm ngay 10% cho đơn đầu tiên',
    logo_url: '/uploads/brand/lanh-skin-logo.jpg',
    primary_color: '#385B40',
    sage_color: '#A8B99A',
    light_green_color: '#E8EFE3',
    cream_color: '#F5F7F1',
    white_color: '#FFFFFF',
    banner_title: 'Vẻ đẹp bắt đầu từ làn da khỏe lành',
    banner_subtitle: 'Tuyển chọn mỹ phẩm thiên nhiên & dược mỹ phẩm dịu lành, minh bạch thành phần, nuôi dưỡng hàng rào bảo vệ da mỗi ngày.',
    banner_cta: 'Khám phá bộ sưu tập',
    banner_link: '/products.html',
    banner_image: '/uploads/banners/hero-banner-1.jpg',
    promo_banner_title: 'Tuần lễ Dưỡng Lành · Ưu đãi đến 30%',
    promo_banner_subtitle: 'Kết hợp bộ đôi Serum Phục Hồi & Kem Dưỡng Ẩm để tối ưu chu trình skincare tối giản chuẩn spa tại nhà.',
    promo_banner_cta: 'Săn ưu đãi ngay',
    promo_banner_image: '/uploads/banners/hero-banner-2.jpg',
    contact_phone: '1900 6868',
    contact_email: 'hello@lanhskin.vn',
    contact_address: '128 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    contact_map_url: 'https://www.google.com/maps/search/?api=1&query=128+Nguyen+Hue+Quan+1+TP+Ho+Chi+Minh',
    contact_map_embed: '',
    contact_hours: '08:30 – 21:30 (Thứ 2 – Chủ Nhật)',
    social_facebook: 'https://facebook.com',
    social_instagram: 'https://instagram.com',
    social_tiktok: 'https://tiktok.com',
    social_gmail: 'hello@lanhskin.vn',
    social_facebook_label: 'LÀNH SKIN Official',
    social_instagram_label: '@lanhskin.vn',
    social_tiktok_label: '@lanhskin.beauty',
    social_gmail_label: 'hello@lanhskin.vn',
    social_facebook_icon: '',
    social_instagram_icon: '',
    social_tiktok_icon: '',
    social_gmail_icon: '',
    header_ticker_mode: 'static',
    header_ticker_speed: 'medium',
    header_show_announcement: '1',
    header_show_search: '1',
    hero_layout: 'split_framed',
    hero_frame_mode: 'framed',
    hero_frame_shape: 'rounded',
    hero_frame_border: 'thin',
    hero_img_effect: 'none',
    hero_frame_color: '#385B40',
    hero_img_blur: '0',
    hero_3d_effect: 'none',
    hero_ripple_on: '0',
    hero_font_style: 'editorial',
    hero_text_effect: 'none',
    hero_title_color: '',
    hero_badge_text: 'Botanical Skincare · New Season',
    hero_secondary_cta: 'Xem danh mục',
    hero_secondary_link: '/categories.html',
    hero_overlay_opacity: '0.72',
    hero_autoplay: '1',
    hero_autoplay_ms: '4500',
    banner_image_secondary: '/uploads/banners/hero-banner-2.jpg',
    hero_slides_json: JSON.stringify([
      {
        slogan: 'BEAUTY BEGINS WITH HEALTHY SKIN.',
        title: 'Vẻ đẹp bắt đầu từ làn da khỏe lành',
        subtitle: 'Tuyển chọn mỹ phẩm thiên nhiên & dược mỹ phẩm dịu lành, minh bạch thành phần, nuôi dưỡng hàng rào bảo vệ da mỗi ngày.',
        cta: 'Khám phá bộ sưu tập',
        link: '/products.html',
        image: '/uploads/banners/hero-banner-1.jpg',
        badge: '100% Chính hãng'
      },
      {
        slogan: 'NATURE · LUXURY · MINIMALIST',
        title: 'Bộ đôi Phục Hồi Rau Má & B5 dịu êm',
        subtitle: 'Hạ nhiệt mẩn đỏ, cấp ẩm sâu đa tầng và khôi phục hàng rào da khỏe mạnh chỉ sau 14 ngày.',
        cta: 'Xem Serum & Kem dưỡng',
        link: '/products.html?category=serum-tinh-chat',
        image: '/uploads/banners/hero-banner-2.jpg',
        badge: 'Ưu đãi đến 30%'
      },
      {
        slogan: 'PERSONALIZED GIFT STUDIO',
        title: 'Thiết kế Hộp Quà & Thiệp câu đối riêng',
        subtitle: 'Tự chọn kiểu hộp theo mùa từ Miễn phí đến Luxury, thêm bao lì xì và gửi link mở quà tương tác cho người thương.',
        cta: 'Thiết kế quà ngay',
        link: '/gifts.html',
        image: '/uploads/products/prod-cream.jpg',
        badge: 'Mới ra mắt'
      }
    ]),
    story_strip_enabled: '1',
    story_strip_title: 'Bài viết & Cẩm nang nổi bật',
    story_strip_speed: '3500',
    story_include_blog: '1',
    story_include_promo: '1',
    story_include_gifts: '1',
    story_custom_items_json: '[]',
    home_sections_json: JSON.stringify({
      value_strip: true,
      story_strip: true,
      categories: true,
      skin_guide: true,
      featured: true,
      gift_banner: true,
      promo: true,
      bestseller: true,
      new_arrivals: true,
      brands: true,
      reviews: true,
      blog: true
    }),
    about_title: 'Về LÀNH SKIN',
    about_lead: 'Chúng tôi tin rằng một làn da đẹp bền vững luôn bắt đầu từ sự lành tính, thấu hiểu và nhịp sống tối giản gần gũi với thiên nhiên.',
    about_story: 'Ra đời với cảm hứng từ thảo mộc Việt Nam kết hợp cùng khoa học da liễu hiện đại, LÀNH SKIN tuyển chọn kỹ lưỡng từng công thức sạch — không cồn khô, không hương liệu gắt, không paraben. Mỗi sản phẩm trên kệ đều được kiểm chứng độ dịu nhẹ cho làn da Châu Á trong khí hậu nhiệt đới ẩm.',
    about_mission: 'Mang đến trải nghiệm chăm sóc da chuẩn mực Nature – Luxury – Minimalist: minh bạch bảng thành phần, giá trị thực chất và đồng hành cùng bạn trên hành trình tìm lại sự cân bằng tự nhiên cho làn da.',
    about_values: 'Thuần khiết từ thiên nhiên|Khoa học da liễu minh bạch|Bao bì thân thiện môi trường|Tư vấn tận tâm chuẩn chuyên gia',
    shipping_fee: '30000',
    free_shipping_min: '499000'
  };

  for (const [k, v] of Object.entries(defaultSettings)) {
    await db.run(
      `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING`,
      [k, v]
    );
  }

  // 2. Seed Admin & Sample Customers
  const adminExists = await db.get(`SELECT id FROM users WHERE email = ?`, ['admin@lanhskin.vn']);
  if (!adminExists) {
    await db.run(`
      INSERT INTO users (name, email, phone, password_hash, role, permissions_json, address, city)
      VALUES (?, ?, ?, ?, 'admin', '["*"]', ?, ?)
      ON CONFLICT (email) DO NOTHING
    `, [
      'Quản trị viên LÀNH SKIN',
      'admin@lanhskin.vn',
      '0909123456',
      hashPassword('Admin@123'),
      '128 Nguyễn Huệ, Quận 1',
      'TP. Hồ Chí Minh'
    ]);
  }

  const demoCustomers = [
    { name: 'Nguyễn Minh Anh', email: 'minhanh@gmail.com', phone: '0912345678', address: '45 Lý Tự Trọng, Quận 1', city: 'TP. Hồ Chí Minh', birthday: '1999-12-30', is_vip: 1, vip_tier: 'vip', password: 'User@123' },
    { name: 'Trần Thu Thảo', email: 'thuthao@gmail.com', phone: '0987654321', address: '22 Hai Bà Trưng, Hoàn Kiếm', city: 'Hà Nội', birthday: '2000-01-15', is_vip: 1, vip_tier: 'gold', password: 'User@123' },
    { name: 'Lê Ngọc Hân', email: 'ngochan@gmail.com', phone: '0933456789', address: '88 Bạch Đằng, Hải Châu', city: 'Đà Nẵng', birthday: '2001-05-20', is_vip: 0, vip_tier: 'member', password: 'User@123' }
  ];

  for (const c of demoCustomers) {
    await db.run(`
      INSERT INTO users (name, email, phone, password_hash, role, address, city, birthday, is_vip, vip_tier)
      VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?, ?)
      ON CONFLICT (email) DO NOTHING
    `, [c.name, c.email, c.phone, hashPassword(c.password), c.address, c.city, c.birthday, c.is_vip, c.vip_tier]);
  }

  // 3. Seed Categories
  const catCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM categories`)).cnt || 0);
  if (catCount === 0) {
    const categories = [
      { name: 'Tẩy trang & Làm sạch', slug: 'lam-sach-da', description: 'Nước tẩy trang, dầu tẩy trang và sữa rửa mặt dịu nhẹ chuẩn pH 5.5.', image: '/uploads/products/prod-cleanser.jpg', sort_order: 1 },
      { name: 'Toner & Nước hoa hồng', slug: 'toner-nuoc-hoa-hong', description: 'Cân bằng độ ẩm, làm dịu tức thì và chuẩn bị nền da hấp thu tinh chất.', image: '/uploads/banners/hero-banner-2.jpg', sort_order: 2 },
      { name: 'Serum & Tinh chất', slug: 'serum-tinh-chat', description: 'Hoạt chất cô đặc phục hồi B5, cấp ẩm rau má, sáng da Niacinamide.', image: '/uploads/products/prod-serum-centella.jpg', sort_order: 3 },
      { name: 'Kem dưỡng ẩm', slug: 'kem-duong-am', description: 'Khóa ẩm mềm mịn, củng cố hàng rào bảo vệ da khỏe mạnh suốt ngày dài.', image: '/uploads/products/prod-cream.jpg', sort_order: 4 },
      { name: 'Chống nắng', slug: 'chong-nang', description: 'Màng lọc phổ rộng UVA/UVB mỏng nhẹ, nâng tông tự nhiên không bí da.', image: '/uploads/products/prod-oil.jpg', sort_order: 5 },
      { name: 'Chăm sóc cơ thể & Môi', slug: 'cham-soc-co-the', description: 'Dưỡng thể thảo mộc, son dưỡng lành tính và liệu pháp thư giãn tại nhà.', image: '/uploads/products/prod-body.jpg', sort_order: 6 }
    ];
    for (const cat of categories) {
      await db.run(`
        INSERT INTO categories (name, slug, description, image, sort_order, is_active)
        VALUES (?, ?, ?, ?, ?, 1)
        ON CONFLICT (slug) DO NOTHING
      `, [cat.name, cat.slug, cat.description, cat.image, cat.sort_order]);
    }
  }

  // 4. Seed Brands
  const brandCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM brands`)).cnt || 0);
  if (brandCount === 0) {
    const brands = [
      { name: 'LÀNH Botanics', origin: 'Việt Nam', description: 'Dòng thảo mộc thuần chay độc quyền từ nông trại hữu cơ Đà Lạt.' },
      { name: 'Centella Lab', origin: 'Hàn Quốc', description: 'Chuyên biệt chiết xuất rau má Madagascar phục hồi da nhạy cảm.' },
      { name: 'La Roche-Posay', origin: 'Pháp', description: 'Dược mỹ phẩm da liễu được bác sĩ khuyên dùng toàn cầu.' },
      { name: 'Cocoon', origin: 'Việt Nam', description: 'Mỹ phẩm thuần chay 100% từ nguyên liệu thiên nhiên Việt Nam.' },
      { name: 'Torriden', origin: 'Hàn Quốc', description: 'Công nghệ Hyaluronic Acid đa phân tử cấp ẩm sâu tầng.' },
      { name: 'Dr.G', origin: 'Hàn Quốc', description: 'Giải pháp khoa học làm dịu và bảo vệ làn da dễ kích ứng.' }
    ];
    for (const b of brands) {
      await db.run(`
        INSERT INTO brands (name, slug, origin, description, is_featured, is_active)
        VALUES (?, ?, ?, ?, 1, 1)
        ON CONFLICT (name) DO NOTHING
      `, [b.name, db.slugify(b.name), b.origin, b.description]);
    }
  }

  // 5. Seed Products
  const prodCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM products`)).cnt || 0);
  if (prodCount === 0) {
    const catMap = {};
    for (const c of await db.all(`SELECT id, slug FROM categories`)) catMap[c.slug] = c.id;
    const brandMap = {};
    for (const b of await db.all(`SELECT id, name FROM brands`)) brandMap[b.name] = b.id;

    const products = [
      {
        sku: 'LS-SRM-001', name: 'Serum Rau Má Phục Hồi Cấp Ẩm Centella 100', cat: 'serum-tinh-chat', brand: 'LÀNH Botanics',
        original_price: 490000, sale_price: 389000, stock: 48, sold_count: 342, volume: '50ml', origin: 'Việt Nam',
        skin_type: 'Da nhạy cảm, da dầu mụn',
        short_description: 'Tinh chất rau má tươi lên men kết hợp Panthenol B5 giúp làm dịu ửng đỏ và phục hồi nền da tức thì.',
        description: 'Serum Rau Má Phục Hồi Cấp Ẩm Centella 100 là biểu tượng chăm sóc da lành tính của LÀNH SKIN. Với 72% chiết xuất rau má tươi từ cao nguyên Đà Lạt cùng phức hợp 5 tầng Hyaluronic Acid và Vitamin B5 (Panthenol 5%), sản phẩm thấm nhanh chỉ sau vài giây, không gây nhờn rít, mang lại làn da căng mọng, dịu mát ngay từ lần đầu sử dụng.',
        ingredients: 'Centella Asiatica Extract (72%), Panthenol (5%), Sodium Hyaluronate, Madecassoside, Allantoin, Glycerin, Beta-Glucan.',
        usage_guide: 'Sau bước làm sạch và toner, nhỏ 2–3 giọt serum ra lòng bàn tay, vỗ nhẹ đều khắp mặt và cổ. Dùng sáng và tối mỗi ngày.',
        cover_image: '/uploads/products/prod-serum-centella.jpg',
        images: ['/uploads/products/prod-serum-centella.jpg', '/uploads/banners/hero-banner-1.jpg', '/uploads/products/prod-cream.jpg'],
        is_featured: 1, is_bestseller: 1, is_new: 1
      },
      {
        sku: 'LS-CLN-002', name: 'Gel Rửa Mặt Thảo Mộc Dịu Nhẹ pH 5.5', cat: 'lam-sach-da', brand: 'LÀNH Botanics',
        original_price: 320000, sale_price: 259000, stock: 64, sold_count: 518, volume: '200ml', origin: 'Việt Nam',
        skin_type: 'Mọi loại da, đặc biệt da nhạy cảm',
        short_description: 'Làm sạch bụi mịn và bã nhờn nhẹ nhàng mà vẫn giữ trọn độ ẩm tự nhiên, không khô căng sau khi rửa.',
        description: 'Công thức gel tạo bọt mịn từ chiết xuất khuynh diệp, trà xanh và cúc La Mã kết hợp amino acid thực vật. Độ pH cân bằng 5.5 giúp bảo vệ lớp màng ẩm sinh học của da, làm sạch sâu lỗ chân lông mà không chứa sulfate hay hương liệu nhân tạo.',
        ingredients: 'Aqua, Coco-Glucoside, Camellia Sinensis Leaf Extract, Eucalyptus Globulus Leaf Water, Chamomilla Recutita Extract, Panthenol.',
        usage_guide: 'Làm ướt mặt, lấy một lượng gel vừa đủ tạo bọt nhẹ với nước, massage tròn trong 60 giây rồi rửa sạch bằng nước mát.',
        cover_image: '/uploads/products/prod-cleanser.jpg',
        images: ['/uploads/products/prod-cleanser.jpg', '/uploads/products/prod-oil.jpg'],
        is_featured: 1, is_bestseller: 1, is_new: 0
      },
      {
        sku: 'LS-CRM-003', name: 'Kem Dưỡng Ẩm Ceramide Khóa Ẩm Sâu 72H', cat: 'kem-duong-am', brand: 'Torriden',
        original_price: 580000, sale_price: 465000, stock: 32, sold_count: 289, volume: '50g', origin: 'Hàn Quốc',
        skin_type: 'Da khô, da thiếu ẩm, da đang treatment',
        short_description: 'Kết cấu kem mịn như lụa chứa 5 loại Ceramide giúp củng cố hàng rào bảo vệ da suốt 72 giờ.',
        description: 'Kem dưỡng ẩm dạng balm-cream tan chảy ngay khi chạm vào da, cung cấp độ ẩm dồi dào từ Ceramide NP/AP/EOP, bơ hạt mỡ hữu cơ và Squalane thực vật. Đặc biệt phù hợp cho làn da đang sử dụng retinol, BHA hoặc chịu ảnh hưởng từ máy lạnh.',
        ingredients: 'Ceramide NP, Ceramide AP, Ceramide EOP, Squalane, Butyrospermum Parkii Butter, Madecassoside, Cholesterol.',
        usage_guide: 'Thoa một lượng bằng hạt đậu ở bước cuối cùng của chu trình dưỡng da buổi sáng và tối.',
        cover_image: '/uploads/products/prod-cream.jpg',
        images: ['/uploads/products/prod-cream.jpg', '/uploads/banners/hero-banner-1.jpg'],
        is_featured: 1, is_bestseller: 1, is_new: 0
      },
      {
        sku: 'LS-SRM-004', name: 'Serum Sáng Da Niacinamide 10% & Vitamin C Tự Nhiên', cat: 'serum-tinh-chat', brand: 'Centella Lab',
        original_price: 540000, sale_price: 429000, stock: 27, sold_count: 215, volume: '30ml', origin: 'Hàn Quốc',
        skin_type: 'Da xỉn màu, thâm mụn, lỗ chân lông to',
        short_description: 'Mờ thâm sau mụn, làm đều màu da và tăng độ rạng rỡ tự nhiên mà không gây châm chích.',
        description: 'Sự kết hợp cân bằng giữa Niacinamide 10%, dẫn xuất Vitamin C ổn định (3-O-Ethyl Ascorbic Acid) và chiết xuất thanh yên xanh giúp ức chế sắc tố tối màu, thu nhỏ diện mạo lỗ chân lông và bảo vệ da khỏi oxy hóa mỗi sáng.',
        ingredients: 'Niacinamide (10%), 3-O-Ethyl Ascorbic Acid, Citrus Junos Fruit Extract, Tranexamic Acid, Zinc PCA.',
        usage_guide: 'Sử dụng 2–3 giọt mỗi sáng và tối trước kem dưỡng. Luôn thoa kem chống nắng vào ban ngày.',
        cover_image: '/uploads/products/prod-serum-glow.jpg',
        images: ['/uploads/products/prod-serum-glow.jpg', '/uploads/banners/hero-banner-2.jpg'],
        is_featured: 1, is_bestseller: 0, is_new: 1
      },
      {
        sku: 'LS-OIL-005', name: 'Dầu Tẩy Trang Hoa Cúc Thuần Chay Cleansing Oil', cat: 'lam-sach-da', brand: 'Cocoon',
        original_price: 395000, sale_price: 319000, stock: 42, sold_count: 196, volume: '150ml', origin: 'Việt Nam',
        skin_type: 'Mọi loại da, kể cả da trang điểm đậm',
        short_description: 'Hòa tan sạch kem chống nắng và lớp trang điểm lì, nhũ hóa nhanh trong nước không gây bít tắc.',
        description: 'Chiết xuất từ dầu hoa trà, dầu jojoba ép lạnh và tinh chất cúc La Mã giúp làm sạch dịu nhẹ mà không gây cay mắt. Kết cấu lỏng nhẹ như nước, dễ dàng nhũ hóa thành lớp sữa mịn trắng và trôi sạch hoàn toàn.',
        ingredients: 'Camellia Japonica Seed Oil, Simmondsia Chinensis Seed Oil, Chamomilla Recutita Flower Oil, Tocopherol.',
        usage_guide: 'Bơm 2–3 lần dầu lên tay khô, massage lên da mặt khô 1 phút. Thêm chút nước ấm nhũ hóa kỹ rồi rửa sạch.',
        cover_image: '/uploads/products/prod-oil.jpg',
        images: ['/uploads/products/prod-oil.jpg', '/uploads/products/prod-cleanser.jpg'],
        is_featured: 0, is_bestseller: 1, is_new: 0
      },
      {
        sku: 'LS-TNR-006', name: 'Toner Trà Xanh Hữu Cơ Cấp Ẩm Cân Bằng', cat: 'toner-nuoc-hoa-hong', brand: 'LÀNH Botanics',
        original_price: 350000, sale_price: 279000, stock: 55, sold_count: 263, volume: '200ml', origin: 'Việt Nam',
        skin_type: 'Da dầu, hỗn hợp thiên dầu, da nhạy cảm',
        short_description: 'Nước trà xanh tươi giàu EGCG giúp làm dịu bã nhờn, cấp ẩm đa tầng và se dịu lỗ chân lông.',
        description: 'Thu hoạch từ những búp trà xanh non hữu cơ vùng Thái Nguyên, toner sở hữu kết cấu trong veo như sương sớm, không cồn khô, nhanh chóng hạ nhiệt và cân bằng độ ẩm lý tưởng sau bước rửa mặt.',
        ingredients: 'Camellia Sinensis Leaf Water (85%), Glycerin, Panthenol, Allantoin, Dipotassium Glycyrrhizate.',
        usage_guide: 'Đổ một lượng vừa đủ ra bông tẩy trang hoặc lòng bàn tay, lau nhẹ hoặc vỗ đều lên mặt sau khi rửa mặt.',
        cover_image: '/uploads/products/prod-cleanser.jpg',
        images: ['/uploads/products/prod-cleanser.jpg', '/uploads/banners/hero-banner-2.jpg'],
        is_featured: 0, is_bestseller: 1, is_new: 1
      },
      {
        sku: 'LS-BDY-007', name: 'Bộ Dưỡng Thể Thảo Mộc & Son Dưỡng Bơ Hạt Mỡ', cat: 'cham-soc-co-the', brand: 'Cocoon',
        original_price: 460000, sale_price: 369000, stock: 19, sold_count: 147, volume: '300ml + 12g', origin: 'Việt Nam',
        skin_type: 'Da khô, cơ thể thiếu mịn màng',
        short_description: 'Combo dưỡng ẩm toàn thân hương khuynh diệp thư giãn kèm son dưỡng môi bơ hạt mỡ mềm mướt.',
        description: 'Bộ đôi lý tưởng cho nghi thức chăm sóc bản thân buổi tối. Sữa dưỡng thể thẩm thấu nhanh, không dính quần áo cùng sáp dưỡng môi giàu vitamin E giúp đôi môi căng mọng suốt đêm.',
        ingredients: 'Butyrospermum Parkii Butter, Coconut Oil, Eucalyptus Essential Oil, Niacinamide, Vitamin E.',
        usage_guide: 'Thoa dưỡng thể ngay sau khi tắm lúc da còn hơi ẩm. Chấm nhẹ son dưỡng lên môi trước khi đi ngủ.',
        cover_image: '/uploads/products/prod-body.jpg',
        images: ['/uploads/products/prod-body.jpg', '/uploads/banners/hero-banner-2.jpg'],
        is_featured: 0, is_bestseller: 0, is_new: 1
      },
      {
        sku: 'LS-SUN-008', name: 'Kem Chống Nắng Phổ Rộng Dịu Nhẹ SPF50+ PA++++', cat: 'chong-nang', brand: 'La Roche-Posay',
        original_price: 535000, sale_price: 445000, stock: 7, sold_count: 412, volume: '50ml', origin: 'Pháp',
        skin_type: 'Da nhạy cảm, da dầu mụn',
        short_description: 'Màng lọc thế hệ mới bảo vệ tối đa trước tia UVA/UVB và ánh sáng xanh, ráo mịn không vệt trắng.',
        description: 'Công thức chống nắng vật lý lai hóa học siêu nhẹ, kiểm soát dầu thừa đến 8 giờ và nâng tông hồng hào tự nhiên. Kháng nước nhẹ, an toàn cho cả vùng da mắt nhạy cảm.',
        ingredients: 'Zinc Oxide, Tinosorb S, Uvinul A Plus, Niacinamide, Centella Extract, Thermal Spring Water.',
        usage_guide: 'Lắc đều trước khi dùng. Thoa lượng khoảng 2 đốt ngón tay trước khi ra nắng 15–20 phút.',
        cover_image: '/uploads/products/prod-oil.jpg',
        images: ['/uploads/products/prod-oil.jpg', '/uploads/banners/hero-banner-1.jpg'],
        is_featured: 1, is_bestseller: 1, is_new: 0
      },
      {
        sku: 'LS-SRM-009', name: 'Tinh Chất Phục Hồi Da Đêm Botanical Elixir', cat: 'serum-tinh-chat', brand: 'Dr.G',
        original_price: 680000, sale_price: 549000, stock: 6, sold_count: 178, volume: '30ml', origin: 'Hàn Quốc',
        skin_type: 'Da mệt mỏi, dấu hiệu lão hóa sớm',
        short_description: 'Nuôi dưỡng làn da căng bóng rạng rỡ mỗi sáng với Bakuchiol thực vật và Peptide sinh học.',
        description: 'Thay thế hoàn hảo cho Retinol truyền thống đối với làn da nhạy cảm: Bakuchiol 1% từ hạt babchi kết hợp phức hợp 4 Peptide giúp cải thiện độ đàn hồi, làm mờ nếp nhăn li ti mà không gây bong tróc.',
        ingredients: 'Bakuchiol (1%), Palmitoyl Tripeptide-1, Adenosine, Squalane, Camellia Seed Oil, Ceramide NP.',
        usage_guide: 'Dùng 2–3 giọt vào buổi tối sau toner, khóa ẩm lại bằng kem dưỡng.',
        cover_image: '/uploads/products/prod-serum-glow.jpg',
        images: ['/uploads/products/prod-serum-glow.jpg', '/uploads/products/prod-cream.jpg'],
        is_featured: 0, is_bestseller: 0, is_new: 1
      },
      {
        sku: 'LS-CRM-010', name: 'Kem Dưỡng Gel Rau Má Kiềm Dầu Dịu Đỏ', cat: 'kem-duong-am', brand: 'Dr.G',
        original_price: 450000, sale_price: 349000, stock: 38, sold_count: 234, volume: '70ml', origin: 'Hàn Quốc',
        skin_type: 'Da dầu, da mụn, dễ ửng đỏ',
        short_description: 'Dạng gel mát lạnh thấm nhanh tức thì, cấp nước không dầu và làm dịu nốt mụn sưng.',
        description: 'Giải pháp khóa ẩm chuẩn chỉnh cho khí hậu nóng ẩm Việt Nam. Công thức 5-Cica Complex giảm nhiệt độ bề mặt da, điều tiết bã nhờn nhưng vẫn duy trì độ mềm mướt mịn màng suốt ngày.',
        ingredients: '5-Cica Complex, Niacinamide, Beta-Glucan, Panthenol, Green Tea Extract, Hyaluronic Acid.',
        usage_guide: 'Dùng sáng và tối sau serum. Có thể để tủ lạnh 10 phút trước khi thoa để làm dịu da đi nắng.',
        cover_image: '/uploads/products/prod-cream.jpg',
        images: ['/uploads/products/prod-cream.jpg', '/uploads/products/prod-serum-centella.jpg'],
        is_featured: 0, is_bestseller: 1, is_new: 0
      },
      {
        sku: 'LS-TNR-011', name: 'Nước Cân Bằng PHA Dịu Nhẹ Sáng Mịn Lỗ Chân Lông', cat: 'toner-nuoc-hoa-hong', brand: 'Torriden',
        original_price: 410000, sale_price: 329000, stock: 25, sold_count: 131, volume: '200ml', origin: 'Hàn Quốc',
        skin_type: 'Da sần sùi, mụn đầu đen nhẹ, nhạy cảm',
        short_description: 'Tẩy tế bào chết hóa học thế hệ dịu nhẹ PHA 2% kết hợp trà xanh giúp bề mặt da mịn màng.',
        description: 'Không châm chích như AHA/BHA nồng độ cao, Gluconolactone (PHA) nhẹ nhàng lấy đi lớp sừng xỉn màu và cấp ẩm đồng thời, giúp serum thẩm thấu tốt hơn.',
        ingredients: 'Gluconolactone (2%), Camellia Sinensis Extract, Betaine, Allantoin, Hyaluronic Acid.',
        usage_guide: 'Dùng buổi tối 3–4 lần/tuần bằng bông tẩy trang hoặc vỗ trực tiếp.',
        cover_image: '/uploads/products/prod-cleanser.jpg',
        images: ['/uploads/products/prod-cleanser.jpg', '/uploads/products/prod-oil.jpg'],
        is_featured: 0, is_bestseller: 0, is_new: 1
      },
      {
        sku: 'LS-BDY-012', name: 'Sữa Tắm Thảo Mộc Khuynh Diệp Thư Giãn', cat: 'cham-soc-co-the', brand: 'LÀNH Botanics',
        original_price: 295000, sale_price: 235000, stock: 4, sold_count: 184, volume: '300ml', origin: 'Việt Nam',
        skin_type: 'Mọi loại da cơ thể',
        short_description: 'Làm sạch êm ái với tinh dầu khuynh diệp và trà xanh thiên nhiên, lưu hương spa tinh tế.',
        description: 'Không chứa SLS/SLES hay paraben, sữa tắm LÀNH Botanics tạo lớp bọt bông mềm giúp giải tỏa mệt mỏi sau ngày dài và dưỡng làn da cơ thể ẩm mịn mượt mà.',
        ingredients: 'Aqua, Sodium Cocoyl Isethionate, Eucalyptus Oil, Green Tea Extract, Glycerin, Aloe Vera Juice.',
        usage_guide: 'Tạo bọt trên bông tắm ướt, thoa đều toàn thân và xả sạch bằng nước.',
        cover_image: '/uploads/products/prod-body.jpg',
        images: ['/uploads/products/prod-body.jpg', '/uploads/products/prod-cleanser.jpg'],
        is_featured: 0, is_bestseller: 0, is_new: 0
      }
    ];

    for (const p of products) {
      await db.run(`
        INSERT INTO products (
          sku, name, slug, category_id, brand_id, brand_name,
          original_price, sale_price, stock, sold_count,
          short_description, description, ingredients, usage_guide,
          skin_type, volume, origin, cover_image, images_json,
          is_active, is_featured, is_bestseller, is_new
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
        ON CONFLICT (sku) DO NOTHING
      `, [
        p.sku, p.name, db.slugify(p.name),
        catMap[p.cat] || null, brandMap[p.brand] || null, p.brand,
        p.original_price, p.sale_price, p.stock, p.sold_count,
        p.short_description, p.description, p.ingredients, p.usage_guide,
        p.skin_type, p.volume, p.origin, p.cover_image, JSON.stringify(p.images),
        p.is_featured, p.is_bestseller, p.is_new
      ]);
    }
  }

  // 6. Seed Coupons
  const couponCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM coupons`)).cnt || 0);
  if (couponCount === 0) {
    const coupons = [
      ['LANH10', 'Giảm 10% đơn đầu tiên', 'Áp dụng cho mọi sản phẩm trên đơn hàng từ 250.000đ.', 'percent', 10, 100000, 250000, 500, 42, '2027-12-31'],
      ['GREEN50K', 'Giảm ngay 50.000đ', 'Dành cho đơn hàng chăm sóc da từ 450.000đ.', 'fixed', 50000, 50000, 450000, 300, 68, '2027-12-31'],
      ['SKIN20', 'Ưu đãi 20% Tuần lễ Dưỡng Lành', 'Giảm tối đa 150.000đ cho đơn hàng từ 700.000đ.', 'percent', 20, 150000, 700000, 150, 23, '2027-06-30'],
      ['FREESHIP30', 'Hỗ trợ 30.000đ vận chuyển', 'Áp dụng cho đơn hàng từ 200.000đ.', 'fixed', 30000, 30000, 200000, 1000, 114, '2027-12-31']
    ];
    for (const cp of coupons) {
      await db.run(`
        INSERT INTO coupons (code, title, description, discount_type, discount_value, max_discount, min_order_amount, usage_limit, used_count, expires_at, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        ON CONFLICT (code) DO NOTHING
      `, cp);
    }
  }

  // 7. Seed Reviews
  const reviewCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM reviews`)).cnt || 0);
  if (reviewCount === 0) {
    const allProds = await db.all(`SELECT id, sku FROM products`);
    const bySku = Object.fromEntries(allProds.map(p => [p.sku, p.id]));
    const reviews = [
      { sku: 'LS-SRM-001', author: 'Minh Anh', rating: 5, comment: 'Dùng 2 tuần da dịu hẳn, các vết mẩn đỏ hai bên má giảm rõ rệt. Kết cấu thấm nhanh cực thích!' },
      { sku: 'LS-SRM-001', author: 'Phương Linh', rating: 5, comment: 'Lọ thủy tinh mờ cầm rất sang, không mùi hắc, hợp da dầu mụn của mình tuyệt đối.' },
      { sku: 'LS-CLN-002', author: 'Thu Thảo', rating: 5, comment: 'Rửa xong da mềm mịn không hề bị căng rít. Đã mua lại chai thứ 3 tại LÀNH SKIN.' },
      { sku: 'LS-CRM-003', author: 'Ngọc Hân', rating: 5, comment: 'Kem khóa ẩm cực đỉnh cho da đang dùng retinol, sáng dậy da mướt như sương.' },
      { sku: 'LS-SRM-004', author: 'Thanh Trúc', rating: 4, comment: 'Thâm mụn mờ đi sau 3 tuần, sáng dậy da đều màu hơn hẳn. Sẽ tiếp tục ủng hộ!' },
      { sku: 'LS-TNR-006', author: 'Hồng Nhung', rating: 5, comment: 'Mùi trà xanh tự nhiên dễ chịu, vỗ lên da mát rượi luôn.' },
      { sku: 'LS-SUN-008', author: 'Khánh Vy', rating: 5, comment: 'Nâng tông nhẹ nhàng đi làm không cần đánh nền, kiềm dầu tốt cả buổi.' },
      { sku: 'LS-OIL-005', author: 'Bảo Trân', rating: 5, comment: 'Nhũ hóa siêu sạch, không cay mắt chút nào dù tẩy mascara chống nước.' }
    ];
    for (const r of reviews) {
      if (bySku[r.sku]) {
        await db.run(`INSERT INTO reviews (product_id, author_name, rating, comment, is_approved) VALUES (?, ?, ?, ?, 1)`, [bySku[r.sku], r.author, r.rating, r.comment]);
      }
    }
    for (const p of allProds) {
      await db.recalcProductRating(p.id);
    }
  }

  // 8. Seed Blog Posts (always insert missing preset articles so carousel is rich & full!)
  const posts = [
    {
      title: 'Chu trình skincare tối giản 4 bước cho làn da khỏe lành suốt bốn mùa',
      slug: 'chu-trinh-skincare-toi-gian-4-buoc',
      category: 'Chu trình dưỡng da',
      read_time: '4 phút đọc',
      cover_image: '/uploads/banners/hero-banner-1.jpg',
      excerpt: 'Không cần 10 bước cầu kỳ, làn da bạn thực chất chỉ cần Làm sạch – Cân bằng – Phục hồi – Bảo vệ đúng cách mỗi ngày.',
      content: `Nhiều nghiên cứu da liễu hiện đại chỉ ra rằng việc xếp chồng quá nhiều hoạt chất cùng lúc dễ khiến hàng rào bảo vệ da quá tải và kích ứng.\n\n1. Làm sạch dịu nhẹ (pH 5.5)\nBắt đầu bằng dầu/nước tẩy trang vào buổi tối và gel rửa mặt không sulfate để giữ trọn lớp màng ẩm tự nhiên.\n\n2. Cân bằng với Toner thảo mộc\nMột lớp toner trà xanh hoặc hoa cúc không cồn sẽ giúp hạ nhiệt làn da, cấp ẩm tức thì và mở đường cho tinh chất thẩm thấu sâu hơn.\n\n3. Đặc trị có chọn lọc\nChọn tối đa 1–2 serum theo nhu cầu ưu tiên: Rau má + B5 khi da cần phục hồi, hoặc Niacinamide khi muốn làm sáng và mờ thâm.\n\n4. Khóa ẩm & Chống nắng phổ rộng\nKem dưỡng chứa Ceramide buổi tối và kem chống nắng SPF50+ mỗi sáng là chìa khóa vàng bảo toàn mọi công sức dưỡng da của bạn.`
    },
    {
      title: 'Rau má (Centella Asiatica) và Panthenol B5: Bộ đôi vàng cho da nhạy cảm',
      slug: 'rau-ma-va-panthenol-b5-phuc-hoi-da',
      category: 'Bảng thành phần',
      read_time: '5 phút đọc',
      cover_image: '/uploads/products/prod-serum-centella.jpg',
      excerpt: 'Khám phá lý do bộ đôi thảo mộc và vitamin B5 luôn nằm trong top đầu công thức phục hồi da đỏ rát và mụn ẩn.',
      content: `Trong thế giới mỹ phẩm thiên nhiên, hiếm có thành phần nào được cả Đông y lẫn da liễu hiện đại đánh giá cao như Rau má (Centella Asiatica).\n\nBốn hợp chất hoạt tính chính gồm Asiaticoside, Madecassoside, Asiatic Acid và Madecassic Acid giúp làm dịu nhanh tình trạng viêm đỏ, thúc đẩy tái tạo mô và củng cố mạng lưới collagen dưới da.\n\nKhi kết hợp cùng Panthenol (Vitamin B5) nồng độ 2–5%, hiệu quả giữ nước tăng gấp đôi, giảm rõ rệt hiện tượng mất nước qua biểu bì (TEWL) ở làn da yếu sau nặn mụn, cháy nắng hoặc treatment mạnh.\n\nMẹo nhỏ: Hãy thoa serum rau má B5 ngay trên nền da còn hơi ẩm sau bước toner để các phân tử ngậm nước phát huy công dụng tối đa.`
    },
    {
      title: 'Cách chọn kem chống nắng phù hợp khí hậu nhiệt đới ẩm Việt Nam',
      slug: 'cach-chon-kem-chong-nang-khi-hau-nhiet-doi',
      category: 'Bảo vệ da',
      read_time: '4 phút đọc',
      cover_image: '/uploads/banners/hero-banner-2.jpg',
      excerpt: 'Tránh bít tắc, vệt trắng và bóng dầu suốt 8 giờ làm việc với những tiêu chí chọn màng lọc thông minh.',
      content: `Với chỉ số tia UV thường xuyên đạt mức cao tại Việt Nam, kem chống nắng không chỉ là bước làm đẹp mà còn là bước bảo vệ sức khỏe làn da quan trọng nhất.\n\n• Ưu tiên chỉ số tối thiểu SPF50+ và PA++++ để chống cả tia UVB gây sạm cháy lẫn tia UVA gây lão hóa sớm.\n• Với da dầu mụn: chọn kết cấu milk/fluid hoặc gel ráo mịn, nhãn "non-comedogenic" không gây bít tắc.\n• Với da nhạy cảm: ưu tiên màng lọc vật lý lai hóa học thế hệ mới kết hợp Niacinamide và nước khoáng làm dịu.\n• Lượng dùng chuẩn: khoảng 2 đốt ngón tay cho toàn bộ khuôn mặt và cổ, thoa lại sau 3–4 giờ nếu hoạt động ngoài trời.`
    },
    {
      title: 'Niacinamide 5% hay 10%: Đâu là nồng độ lý tưởng cho người mới bắt đầu?',
      slug: 'niacinamide-5-hay-10-cho-nguoi-moi',
      category: 'Bảng thành phần',
      read_time: '3 phút đọc',
      cover_image: '/uploads/products/prod-serum-glow.jpg',
      excerpt: 'Không phải nồng độ càng cao càng hiệu quả — bí quyết dùng Niacinamide mờ thâm sáng da không lo kích ứng.',
      content: `Các nghiên cứu lâm sàng cho thấy Niacinamide ở nồng độ 2–5% đã đủ để củng cố hàng rào bảo vệ da, giảm thâm sau mụn và điều tiết dầu thừa êm ái.\n\nNếu bạn mới bắt đầu hoặc có nền da nhạy cảm, hãy ưu tiên 4–5% vào buổi sáng và tối. Nồng độ 10% phù hợp hơn với da dầu khỏe đã quen hoạt chất.`
    },
    {
      title: 'Double Cleansing đúng chuẩn: Dùng dầu tẩy trang sao cho không lên mụn ẩn?',
      slug: 'double-cleansing-dung-chuan-khong-mun-an',
      category: 'Làm sạch da',
      read_time: '4 phút đọc',
      cover_image: '/uploads/products/prod-oil.jpg',
      excerpt: 'Chìa khóa nằm ở 30 giây nhũ hóa với nước ấm và chọn sữa rửa mặt pH dịu nhẹ ở bước thứ hai.',
      content: `Nhiều bạn e ngại dầu tẩy trang gây bí da, nhưng thực tế nguyên nhân thường do bước nhũ hóa chưa kỹ.\n\n• Giữ tay và mặt khô khi massage dầu tẩy trang 45 giây.\n• Thêm từng chút nước ấm để dầu chuyển sang dạng sữa trắng đục hoàn toàn.\n• Rửa sạch và tiếp tục bằng sữa rửa mặt tạo bọt dịu nhẹ pH 5.5.`
    },
    {
      title: 'Bí quyết khóa ẩm với Ceramide cho làn da căng mướt suốt mùa hanh khô',
      slug: 'bi-quyet-khoa-am-voi-ceramide',
      category: 'Phục hồi da',
      read_time: '4 phút đọc',
      cover_image: '/uploads/products/prod-cream.jpg',
      excerpt: 'Hiểu đúng vai trò "lớp vữa" giữ nước của Ceramide và cách phối cùng B5, HA để giảm bong tróc rõ rệt.',
      content: `Ceramide chiếm tới ~50% lớp lipid tự nhiên của da. Khi da bong tróc, châm chích sau điều trị hoặc khi trời chuyển lạnh, bổ sung Ceramide NP/AP/EOP giúp vá lại hàng rào ẩm nhanh chóng và giữ nền da mềm mịn tới sáng hôm sau.`
    },
    {
      title: 'Lộ trình skincare dịu nhẹ cho da dầu mụn trong mùa nắng nóng',
      slug: 'lo-trinh-skincare-cho-da-dau-mun',
      category: 'Chu trình dưỡng da',
      read_time: '5 phút đọc',
      cover_image: '/uploads/products/prod-cleanser.jpg',
      excerpt: 'Cân bằng giữa kiềm dầu và cấp nước để lỗ chân lông thông thoáng mà không bị đổ dầu bù.',
      content: `Da càng thiếu nước càng tiết nhiều dầu thừa hơn để tự bảo vệ. Hãy giữ chu trình gọn nhẹ: gel rửa mặt dịu nhẹ, toner PHA cân bằng 3–4 lần/tuần, gel dưỡng rau má không dầu và chống nắng finish ráo mịn.`
    },
    {
      title: 'Thư giãn cơ thể cuối ngày: Liệu pháp hương thảo mộc spa tại nhà',
      slug: 'lieu-phap-huong-thao-moc-spa-tai-nha',
      category: 'Chăm sóc cơ thể',
      read_time: '3 phút đọc',
      cover_image: '/uploads/products/prod-body.jpg',
      excerpt: '5 phút tắm ấm cùng tinh dầu khuynh diệp và trà xanh giúp thả lỏng tâm trí, nâng chất lượng giấc ngủ.',
      content: `Một làn da rạng rỡ cũng bắt nguồn từ giấc ngủ sâu và tinh thần thư thái. Hãy thử ngâm chân nước ấm hoặc sử dụng sữa tắm thảo mộc không SLS/SLES mỗi tối để giải tỏa căng thẳng sau ngày làm việc dài.`
    },
    {
      title: 'Bakuchiol vs Retinol: Hoạt chất trẻ hóa nào hợp với làn da nhạy cảm?',
      slug: 'bakuchiol-vs-retinol-da-nhay-cam',
      category: 'Bảng thành phần',
      read_time: '5 phút đọc',
      cover_image: '/uploads/products/prod-serum-glow.jpg',
      excerpt: 'So sánh ưu nhược điểm của giải pháp thực vật lành tính Bakuchiol và Retinol truyền thống.',
      content: `Bakuchiol chiết xuất từ hạt babchi mang lại hiệu quả cải thiện độ đàn hồi và làm mịn nếp nhăn li ti tương tự Retinol nhưng hạn chế tối đa tình trạng đỏ rát, bong tróc và nhạy nắng — lựa chọn lý tưởng cho da mới tập chống lão hóa.`
    }
  ];
  for (const post of posts) {
    await db.run(`
      INSERT INTO blog_posts (title, slug, category, excerpt, content, cover_image, author, read_time, is_published)
      VALUES (?, ?, ?, ?, ?, ?, 'LÀNH SKIN Editorial', ?, 1)
      ON CONFLICT (slug) DO NOTHING
    `, [post.title, post.slug, post.category, post.excerpt, post.content, post.cover_image, post.read_time]);
  }

  // 9. Seed Sample Orders
  const orderCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM orders`)).cnt || 0);
  if (orderCount === 0) {
    const customers = await db.all(`SELECT id, name, email, phone, address, city FROM users WHERE role = 'customer'`);
    const prods = await db.all(`SELECT id, sku, name, sale_price, cover_image FROM products ORDER BY id ASC`);
    if (customers.length > 0 && prods.length >= 4) {
      const sampleOrders = [
        { code: 'LS261201', daysAgo: 6, custIdx: 0, status: 'delivered', pay: 'bank_transfer', pStatus: 'paid', items: [{ idx: 0, qty: 1 }, { idx: 1, qty: 1 }], coupon: 'LANH10' },
        { code: 'LS261202', daysAgo: 5, custIdx: 1, status: 'delivered', pay: 'momo', pStatus: 'paid', items: [{ idx: 2, qty: 1 }, { idx: 5, qty: 1 }], coupon: '' },
        { code: 'LS261203', daysAgo: 4, custIdx: 2, status: 'delivered', pay: 'cod', pStatus: 'paid', items: [{ idx: 3, qty: 1 }, { idx: 7, qty: 1 }], coupon: 'GREEN50K' },
        { code: 'LS261204', daysAgo: 3, custIdx: 0, status: 'shipping', pay: 'vnpay', pStatus: 'paid', items: [{ idx: 4, qty: 1 }, { idx: 6, qty: 1 }], coupon: '' },
        { code: 'LS261205', daysAgo: 2, custIdx: 1, status: 'confirmed', pay: 'bank_transfer', pStatus: 'paid', items: [{ idx: 0, qty: 2 }], coupon: 'GREEN50K' },
        { code: 'LS261206', daysAgo: 1, custIdx: 2, status: 'delivered', pay: 'cod', pStatus: 'paid', items: [{ idx: 8, qty: 1 }, { idx: 9, qty: 1 }], coupon: 'SKIN20' },
        { code: 'LS261207', daysAgo: 0, custIdx: 0, status: 'pending', pay: 'cod', pStatus: 'unpaid', items: [{ idx: 1, qty: 1 }, { idx: 5, qty: 1 }], coupon: '' },
        { code: 'LS261208', daysAgo: 0, custIdx: 1, status: 'shipping', pay: 'momo', pStatus: 'paid', items: [{ idx: 0, qty: 1 }, { idx: 2, qty: 1 }], coupon: 'LANH10' },
        { code: 'LS261209', daysAgo: 2, custIdx: 2, status: 'cancelled', pay: 'cod', pStatus: 'unpaid', items: [{ idx: 11, qty: 1 }], coupon: '' }
      ];

      for (const o of sampleOrders) {
        const cust = customers[o.custIdx % customers.length];
        let subtotal = 0;
        const lines = o.items.map(it => {
          const p = prods[it.idx % prods.length];
          const lineTotal = Number(p.sale_price) * it.qty;
          subtotal += lineTotal;
          return { p, qty: it.qty, lineTotal };
        });
        let discount = 0;
        if (o.coupon === 'LANH10') discount = Math.min(Math.round(subtotal * 0.1), 100000);
        if (o.coupon === 'GREEN50K') discount = 50000;
        if (o.coupon === 'SKIN20') discount = Math.min(Math.round(subtotal * 0.2), 150000);
        const shipFee = subtotal - discount >= 499000 ? 0 : 30000;
        const total = Math.max(0, subtotal - discount + shipFee);
        const ts = db.nowVn(-o.daysAgo);

        const orderId = await db.insert(`
          INSERT INTO orders (
            order_code, user_id, customer_name, customer_email, customer_phone,
            shipping_address, shipping_city, shipping_note, payment_method, payment_status,
            subtotal, discount_amount, coupon_code, shipping_fee, total_amount, status,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          o.code, cust.id, cust.name, cust.email, cust.phone,
          cust.address, cust.city, 'Giao giờ hành chính giúp mình nhé.',
          o.pay, o.pStatus, subtotal, discount, o.coupon, shipFee, total, o.status,
          ts, ts
        ]);
        for (const l of lines) {
          await db.run(`
            INSERT INTO order_items (order_id, product_id, product_name, product_sku, product_image, unit_price, quantity, line_total)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `, [orderId, l.p.id, l.p.name, l.p.sku, l.p.cover_image, l.p.sale_price, l.qty, l.lineTotal]);
        }
      }
    }
  }

  // 10. Seed Background Themes (4 Seasons + Festivals)
  const hasAnyActive = Number((await db.get(`SELECT COUNT(*) AS cnt FROM background_themes WHERE is_active = 1`)).cnt || 0) > 0;
  const presetThemes = [
    ['Tết Xuân An Lành (Pháo Hoa & Hoa Đào)', 'tet-xuan-an-lanh', 1, 'gradient', '#FFF9F0', '#FBECE0', '', 0.15, '#B8332A', '#D4A537', 'mixed_tet', 36, 'medium', 0.9, 1, 1, 1, 'Chúc Mừng Năm Mới · Xuân An Lành — Lì xì mã LANH10 giảm 10% & Freeship từ 499K', '🌸,🌼,✨', 'festival', 1, '#FFF9F0,#FCEEE2,#FFF3DC,#FBE7E3', 'slow'],
    ['Tết Đỏ Hoàng Kim (Lễ Hội Rực Rỡ)', 'tet-do-hoang-kim', 0, 'gradient', '#FFF4EC', '#F9DFD4', '', 0.2, '#A8241C', '#E0AE3B', 'tet', 50, 'medium', 0.95, 1, 1, 1, 'Đón Tết Rạng Rỡ Cùng LÀNH SKIN · Ưu đãi Xuân đến 30% & Quà tặng Lì xì', '🧧,🌼,🌸,✨', 'festival', 1, '#FFF2E6,#FADED6,#FFF0CA,#F8D9D2', 'medium'],
    ['Trung Thu (Trăng Rằm, Thỏ & Bánh)', 'trung-thu-trang-ram', 0, 'gradient', '#1F2A44', '#3D3B68', '', 0.12, '#D95338', '#F4C553', 'midautumn', 28, 'slow', 0.94, 1, 0, 1, '🌕 Tết Trung Thu Đoàn Viên — Trăng rằm sáng tỏ, làn da mịn màng cùng LÀNH SKIN', '🥮,🐰,🌕,✨', 'festival', 1, '#1E2944,#393463,#2A2B55,#463D6E', 'slow'],
    ['Giáng Sinh An Lành (Tuyết & Sao Nến)', 'giang-sinh-an-lanh', 0, 'gradient', '#F4F8F6', '#FAECEE', '', 0.12, '#B02A30', '#C9A243', 'christmas', 42, 'slow', 0.9, 1, 0, 1, 'Merry Christmas · Mùa Quà Tặng An Lành — Giảm 15% Set Quà Noel & Miễn phí thiệp', '❄️,🎄,✨,⭐', 'festival', 1, '#F3F8F5,#FAF0F0,#FBF6E9,#EEF6F2', 'medium'],
    ['Halloween Huyền Bí (Dơi & Khói Tím Cam)', 'halloween-huyen-bi', 0, 'gradient', '#F2EBF7', '#FBE9DC', '', 0.15, '#6B3FA0', '#E8832A', 'halloween', 34, 'slow', 0.9, 0, 0, 1, 'Happy Halloween · Chăm Da Rạng Rỡ Đêm Lễ Hội — Ưu đãi bí ẩn đến 25%', '🎃,✨,🦇,🍂', 'festival', 1, '#EFE6F7,#FCE6D6,#EBE1F5,#FEF0DF', 'medium'],
    ['Vu Lan Báo Hiếu (Sen Hồng Bay Lên)', 'le-vu-lan-sen-hong', 0, 'gradient', '#FFF8F3', '#FCEEF4', '', 0.1, '#C26C86', '#E5B95C', 'vulan', 30, 'slow', 0.9, 0, 0, 1, '🌸 Mùa Vu Lan An Lành — Gửi trọn hiếu kính & yêu thương qua món quà thiên nhiên', '🪷,🌸,✨', 'festival', 1, '#FFF9F4,#FCECF3,#FFF4E6,#F8EBF2', 'slow'],
    ['Lễ Tạ Ơn (Lá Sồi Vàng Đồng)', 'le-ta-on-la-soi', 0, 'gradient', '#FDF5E9', '#F4E2CC', '', 0.12, '#A86228', '#D9A045', 'thanksgiving', 30, 'slow', 0.9, 0, 0, 1, '🍂 Happy Thanksgiving · Trân trọng gửi lời cảm ơn tới làn da & người thương', '🍂,🍁,🌾,✨', 'festival', 1, '#FDF5E9,#F4E0C9,#FBF1DE,#EFE0CC', 'slow'],
    ['20/10 · Phụ Nữ Việt Nam (Hồng Nhung & Lụa)', 'le-20-10-phu-nu', 0, 'gradient', '#FFF5F7', '#FDE9EE', '', 0.12, '#9B1B3E', '#DFC085', 'women_2010', 38, 'slow', 0.92, 0, 1, 1, 'Chúc mừng Ngày Phụ nữ Việt Nam 20/10 · Tặng hộp quà & thiệp viết tay miễn phí', '🌹,🌸,💗,✨', 'festival', 1, '#FFF5F7,#FCE6EC,#FFF3EC,#FBEBF2', 'slow'],
    ['20/11 · Tri Ân Thầy Cô (Hướng Dương & Ngọc)', 'le-20-11-tri-an', 0, 'gradient', '#FFFBF2', '#E8F7F5', '', 0.12, '#2B8E88', '#E5B43B', 'teacher_2011', 34, 'slow', 0.9, 0, 1, 1, 'Chào mừng 20/11 · Tri Ân Người Lái Đò — Gửi trọn yêu thương qua Hộp Quà LÀNH SKIN', '🌻,💐,✨', 'festival', 1, '#FFFBF2,#E6F6F4,#FCF2DC,#EDF7F4', 'slow'],
    ['08/03 · Quốc Tế Phụ Nữ (Lavender & Mẫu Đơn)', 'le-08-03-phu-nu', 0, 'gradient', '#F6F1FC', '#FCEFF6', '', 0.1, '#8F6BC8', '#D689B6', 'women_0803', 36, 'slow', 0.9, 0, 0, 1, '💐 Chúc mừng 08/03 — Dịu dàng, kiêu hãnh & rạng ngời như hoa lavender mùa xuân', '💜,🌸,💐,✨', 'festival', 1, '#F6F0FC,#FDEFF6,#EFE9FA,#F8EBF6', 'slow'],
    ['14/02 · Valentine (Hồng Đỏ & Tim Ruby)', 'le-14-02-valentine', 0, 'gradient', '#FFF1F3', '#FBE0E6', '', 0.12, '#C81D4E', '#E8A5B4', 'valentine', 38, 'medium', 0.92, 0, 0, 1, '❤️ Happy Valentine 14/02 — Gửi trao yêu thương ngọt ngào tới nửa kia của bạn', '❤️,🌹,💖,✨', 'festival', 1, '#FFF0F3,#FCE0E7,#FFE8EE,#FADAE3', 'medium'],
    ['20/05 (520) · Tim Hồng Đào & Bọt Sáng', 'le-20-05-520', 0, 'gradient', '#FFF4F2', '#FFE8EE', '', 0.1, '#E67388', '#F8C4C8', 'love_520', 36, 'slow', 0.92, 0, 0, 1, '💗 Ngày 520 · Nói lời yêu thương nhẹ nhàng mỗi ngày cùng LÀNH SKIN', '💗,🫧,✨,🌸', 'festival', 1, '#FFF4F2,#FFE8EE,#FFF8F0,#FCEEF4', 'medium'],
    ['Thất Tịch 7/7 ÂL (Đèn Khổng Minh & Sao Băng)', 'that-tich-ngan-ha', 0, 'gradient', '#222246', '#463168', '', 0.16, '#6C56A8', '#F2C66D', 'qixi', 34, 'slow', 0.94, 0, 0, 1, 'Đêm Thất Tịch · Gắn kết yêu thương qua Dải Ngân Hà — Tặng thiệp đôi & mã LANH10', '⭐,✨,🌙,💫,🌸', 'festival', 1, '#202145,#3F2D63,#28315A,#4D3166', 'slow'],
    ['02/09 · Quốc Khánh (Pháo Hoa, Sao Vàng & Lụa Đỏ)', 'quoc-khanh-02-09', 0, 'gradient', '#FFF3F0', '#FDE9E0', '', 0.12, '#DA251D', '#FFCD28', 'national_0209', 36, 'medium', 0.94, 0, 0, 1, '🇻🇳 Chào Mừng Quốc Khánh 02/09 — Tự hào Việt Nam, rạng rỡ làn da Việt', '⭐,✨,🎆', 'festival', 1, '#FFF3F0,#FCE4DE,#FFF6E0,#FDEAE4', 'medium'],
    ['Mùa Xuân · Hoa Anh Đào & Bướm Pastel', 'mua-xuan-loc-biec', 0, 'gradient', '#F6FAF3', '#FFF0F3', '', 0.1, '#4C7A52', '#E2A6B8', 'spring', 36, 'slow', 0.9, 0, 1, 1, 'Sắc Xuân Tươi Mới · Đánh thức làn da rạng rỡ cùng chiết xuất thiên nhiên', '🌸,🦋,🍃,✨', 'season', 1, '#F5FAF2,#FFF0F3,#FBF8EC,#EEF7F1', 'slow'],
    ['Mùa Hạ · Tia Nắng Vàng & Bọt Nắng', 'mua-ha-nang-vang', 0, 'gradient', '#FFFDF2', '#EAF6F6', '', 0.1, '#2D7D8A', '#E5B24C', 'summer', 30, 'slow', 0.88, 0, 0, 1, 'Chào Mùa Hạ Tươi Mát · Bảo vệ da tối ưu với Chống Nắng SPF50+ PA++++', '☀️,✨,🫧,🍋', 'season', 1, '#FFFDF2,#E9F6F7,#FFF6E3,#EDF8F4', 'slow'],
    ['Mùa Thu · Lá Phong Đỏ Cam Gió Ngang', 'mua-thu-la-vang', 0, 'gradient', '#FCF6EE', '#F6E5D4', '', 0.12, '#B8472A', '#E08238', 'autumn', 34, 'medium', 0.92, 0, 0, 1, 'Thu Dịu Dàng · Khóa ẩm chuyên sâu Ceramide cho làn da mềm mịn suốt ngày', '🍂,🍁,✨', 'season', 1, '#FCF6EE,#F7E7D5,#FBF1E4,#F3E6DA', 'slow'],
    ['Mùa Đông · Bông Tuyết Tinh Thể 6 Cánh', 'mua-dong-tuyet-roi', 0, 'gradient', '#E9F1F7', '#DCE7F2', '', 0.1, '#466B8A', '#A8B9C9', 'winter', 38, 'slow', 0.94, 0, 0, 1, 'Đông Ấm Áp · Dưỡng ẩm phục hồi hàng rào da khỏe lành cùng LÀNH SKIN', '❄️,✨,🤍', 'season', 1, '#E9F1F7,#DCE7F2,#EFF4F8,#E4EEF6', 'slow'],
    ['Thiên Nhiên Xanh Lành (Mặc định)', 'xanh-lanh-mac-dinh', 0, 'gradient', '#F5F7F1', '#E8EFE3', '', 0.1, '#385B40', '#A8B99A', 'leaves', 24, 'slow', 0.78, 0, 0, 0, '', '🍃,🌿,✨', 'season', 1, '#F5F7F1,#E8EFE3,#F0F4EB,#EDF3EA', 'slow'],
    ['Lấp Lánh Ánh Vàng (Sự kiện & Sale)', 'lap-lanh-anh-vang', 0, 'gradient', '#FCFBF7', '#F4EFE3', '', 0.1, '#385B40', '#D4A537', 'sparkles', 38, 'medium', 0.9, 0, 0, 1, 'Tuần lễ Vàng LÀNH SKIN · Nhập mã SKIN20 giảm ngay 20%', '✨,⭐,💫', 'festival', 1, '#FCFBF7,#F6EFE0,#FDF8EC,#F4F0E5', 'medium'],
    ['Anime Sakura Hoàng Hôn', 'anime-sakura-hoang-hon', 0, 'gradient', '#FFEAF3', '#DDE9FF', '', 0.1, '#D15B8C', '#F2C166', 'roses', 38, 'medium', 0.92, 0, 1, 1, '✨ Phong cách Anime Sakura — Ngọt ngào & tỏa sáng như ánh bình minh', '🌸,💖,✨,🦋,🎀', 'anime', 1, '#FFEBF4,#E2ECFF,#FFF1E6,#F2E5FF', 'medium'],
    ['Gothic Huyền Mị Hồng Đen', 'gothic-huyen-mi', 0, 'gradient', '#2A1D2D', '#4A2438', '', 0.16, '#C84B78', '#D8B26B', 'halloween', 32, 'slow', 0.88, 0, 0, 1, '🥀 Gothic Edition — Bí ẩn, sang trọng & quyến rũ cùng LÀNH SKIN', '🥀,🦇,🕯️,✨,🖤', 'gothic', 1, '#2D1E32,#4A2438,#231A2D,#3D1E33', 'slow'],
    ['Cổ Trang Thủy Mặc & Trúc Vàng', 'co-trang-thuy-mac', 0, 'gradient', '#F5F0E6', '#E5EADF', '', 0.12, '#7D4F35', '#C9A24B', 'autumn_leaves', 28, 'slow', 0.86, 1, 1, 1, '🪭 Cổ Trang Thủy Mặc — Vẻ đẹp thanh nhã từ thảo mộc ngàn năm', '🎋,🪭,🌸,🏮,✨', 'cotrang', 1, '#F6F1E6,#E4EADF,#EFE6D8,#EAEFE9', 'slow'],
    ['Dễ Thương Kawaii Pastel', 'de-thuong-kawaii', 0, 'gradient', '#FFF4F7', '#EEF8F2', '', 0.08, '#E07A9B', '#F4C95D', 'summer_sun', 34, 'medium', 0.92, 0, 0, 1, '🎀 Dễ Thương Kawaii — Chăm da xinh yêu mỗi ngày cùng LÀNH SKIN!', '🎀,🍓,☁️,🐰,💖', 'cute', 1, '#FFF3F7,#EEF8F2,#FFF9E6,#F3EEFF', 'medium'],
    ['Nhân Vật Thỏ Ngọc & Mèo Thần Tài', 'nhan-vat-tho-meo', 0, 'gradient', '#FFF7ED', '#F9E8E8', '', 0.1, '#C2463B', '#E5B44D', 'mixed_tet', 30, 'slow', 0.92, 1, 0, 1, '🐱 Mèo Thần Tài & Thỏ Ngọc — Mang tài lộc & làn da căng bóng đến bạn!', '🐱,🐰,🧧,✨,🌼', 'character', 1, '#FFF8EE,#F9E8E8,#FFF1D6,#EEF5EB', 'slow'],
    ['Cảnh Quan Đồi Thông Đà Lạt', 'canh-quan-da-lat', 0, 'gradient', '#EDF4EF', '#DFEAE2', '', 0.12, '#2F573B', '#B8C9A9', 'leaves', 26, 'slow', 0.82, 0, 0, 1, '🌲 Cảnh Quan Đà Lạt — Hít thở không khí trong lành, dưỡng da dịu êm', '🌲,🍃,☁️,🌿,🦋', 'landscape', 1, '#EEF5F0,#DCE8DF,#EAF0EE,#F3F6EE', 'slow'],
    ['Tối giản (Không hiệu ứng)', 'toi-gian', 0, 'color', '#F5F7F1', '#F5F7F1', '', 0, '#385B40', '#A8B99A', 'none', 0, 'slow', 0.5, 0, 0, 0, '', '', 'custom', 0, '#F5F7F1', 'slow']
  ];

  for (const row of presetThemes) {
    const copy = [...row];
    if (hasAnyActive) copy[2] = 0;
    await db.run(`
      INSERT INTO background_themes (
        name, slug, is_active, bg_type, bg_color_start, bg_color_end, bg_image,
        bg_overlay_opacity, accent_color, gold_color, effect_type,
        particle_count, particle_speed, particle_opacity,
        show_lanterns, show_corners, show_greeting, greeting_text, custom_symbols,
        category, color_shift, shift_colors, shift_speed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (slug) DO NOTHING
    `, copy);
  }
  // Ensure existing 20/11 theme gets its dedicated sunflower + turquoise rays effect
  await db.run(`UPDATE background_themes SET effect_type = 'teacher_2011', name = '20/11 · Tri Ân Thầy Cô (Hướng Dương & Ngọc)' WHERE slug = 'le-20-11-tri-an' AND effect_type = 'tet_blossoms'`);

  // 11. Seed Gift Catalog (Free & Tiered Pricing + Seasonal/Festival Recommendations)
  const gcCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM gift_catalog`)).cnt || 0);
  if (gcCount === 0) {
    const boxes = [
      ['box', 'Hộp Kraft Thiên Nhiên (Miễn phí)', 'square', 'free', 0, 'all', '#CBB08D', '#385B40', '', 'Hộp giấy kraft thân thiện môi trường kèm ruy-băng xanh lá tinh tế.', '', '', '', '["🌿","✨"]', 1],
      ['box', 'Túi Quà Xanh Lành (Miễn phí)', 'bag', 'free', 0, 'Mùa Xuân', '#385B40', '#E8EFE3', '', 'Túi quà giấy dày quai xách gọn gàng tiện lợi.', '', '', '', '["🍃","🌸"]', 2],
      ['box', 'Hộp Vuông Nắp Nam Châm Cao Cấp', 'square', 'standard', 35000, 'all', '#385B40', '#D4A537', '', 'Hộp cứng ép kim sang trọng, lót giấy nến thơm dịu.', '', '', '', '["✨","🎀"]', 3],
      ['box', 'Hộp Chữ Nhật Hoa Đào Xuân', 'rect', 'standard', 45000, 'Mùa Xuân', '#F4C6D0', '#385B40', '', 'Phối sắc hoa đào mùa xuân thanh lịch cho bộ skincare.', '', '', '', '["🌸","🦋","✨"]', 4],
      ['box', 'Giỏ Quà Tết Phú Quý (Kèm Lì Xì)', 'basket', 'premium', 79000, 'Tết', '#B8332A', '#E5B44D', '', 'Giỏ quà Tết đỏ vàng rực rỡ tặng kèm bao lì xì & câu đối chúc Xuân.', 'Chúc năm mới An Khang Thịnh Vượng – Vạn Sự Như Ý – Sắc Xuân Rạng Rỡ!', 'Tân Niên Vạn Phúc', 'Xuân Đáo An Khang', '["🧧","🌼","🌸","🏮"]', 5],
      ['box', 'Hộp Lục Giác Hoàng Gia Tết', 'hexagon', 'luxury', 119000, 'Tết', '#9F241D', '#E8BE54', '', 'Hộp lục giác sơn mài sang trọng biếu người thân & đối tác dịp Tết.', 'Kính chúc gia đình một năm mới Phát Tài Phát Lộc, Sức Khỏe Dồi Dào!', 'Xuân An Khang Thịnh Vượng', 'Tết Hạnh Phúc Bình An', '["🧧","🏮","🌼","✨"]', 6],
      ['box', 'Hộp Trái Tim Hồng 20/10 & Kỷ Niệm', 'heart', 'premium', 69000, '20/10', '#E8A8B8', '#FFFFFF', '', 'Hộp trái tim lãng mạn tặng mẹ, chị em, người yêu.', 'Chúc người phụ nữ tuyệt vời luôn rạng rỡ, hạnh phúc và yêu chiều làn da mỗi ngày!', '', '', '["🌹","💗","✨"]', 7],
      ['box', 'Hộp Tròn Giáng Sinh Tuyết Trắng', 'round', 'premium', 75000, 'Giáng sinh', '#1F5C3F', '#C9382E', '', 'Hộp tròn đỏ – xanh thông kèm chuông nhỏ mùa Noel.', 'Merry Christmas! Chúc bạn mùa Giáng Sinh ấm áp, bình an và thật nhiều phép màu!', '', '', '["🎄","❄️","⭐","✨"]', 8],
      ['box', 'Hộp Ngôi Sao Thất Tịch / Sinh Nhật VIP', 'star', 'luxury', 99000, 'Sinh nhật', '#5C4A8A', '#E5C062', '', 'Hộp ngôi sao ánh kim dành riêng cho sinh nhật hoặc đêm Thất Tịch.', 'Chúc tuổi mới lấp lánh như sao trời, luôn khỏe lành và tự tin tỏa sáng!', '', '', '["⭐","🌙","💫","✨"]', 9]
    ];
    const cards = [
      ['card', 'Thiệp Tối Giản Kem Vàng (Miễn phí)', 'classic', 'free', 0, 'all', '#FFFCF7', '#B8975A', '', 'Thiệp giấy mỹ thuật trắng kem trang nhã.', 'Chúc bạn mỗi ngày đều dịu êm và rạng rỡ cùng LÀNH SKIN!', '', '', '["✨","🌿"]', 1],
      ['card', 'Thiệp Xanh Lành Botanical (Miễn phí)', 'rounded', 'free', 0, 'Mùa Xuân', '#F2F7F0', '#385B40', '', 'Phong cách thiên nhiên lá xanh tối giản.', 'Gửi bạn chút bình yên từ thiên nhiên cho làn da khỏe lành mỗi ngày.', '', '', '["🌿","🍃","🌸"]', 2],
      ['card', 'Thiệp Đỏ Tết & Câu Đối (Kèm Bao Lì Xì)', 'arch', 'standard', 25000, 'Tết', '#FFF4E8', '#B8332A', '', 'Có sẵn câu đối đỏ hai bên & bao lì xì chúc Xuân may mắn.', 'Chúc Mừng Năm Mới! Chúc bạn An Khang – Thịnh Vượng – Tươi Trẻ Dài Lâu!', 'Xuân Sang Rạng Rỡ', 'Phúc Lộc Tràn Đầy', '["🧧","🌼","🌸"]', 3],
      ['card', 'Thiệp Trái Tim Hoa Hồng 20/10', 'heart_card', 'standard', 25000, '20/10', '#FFF2F6', '#C25B75', '', 'Dành riêng cho ngày Phụ nữ Việt Nam 20/10 & Kỷ niệm.', 'Chúc bạn luôn xinh đẹp, dịu dàng và được yêu thương thật nhiều!', '', '', '["🌹","💗","✨"]', 4],
      ['card', 'Thiệp Vé Mời Giáng Sinh Noel', 'ticket', 'standard', 25000, 'Giáng sinh', '#F4F9F5', '#A8241C', '', 'Thiết kế dạng vé mời cổ điển ấm áp mùa Noel.', 'Merry Christmas! Gửi trọn ấm áp mùa đông tới bạn và người thân yêu.', '', '', '["🎄","❄️","✨"]', 5],
      ['card', 'Thiệp Gấp Đôi Tri Ân 20/11', 'fold', 'standard', 25000, '20/11', '#FFFBF2', '#8F6A29', '', 'Trang trọng gửi lời cảm ơn sâu sắc tới Thầy/Cô.', 'Kính chúc Thầy/Cô dồi dào sức khỏe, mãi vững tay chèo trên hành trình tri thức!', '', '', '["🌻","💐","✨"]', 6],
      ['card', 'Thiệp Dải Ngân Hà Thất Tịch', 'arch', 'premium', 35000, 'Thất tịch', '#F3F0FA', '#6C56A8', '', 'Mộng mơ ánh sao tím hồng đêm Ngưu Lang Chức Nữ.', 'Dưới dải Ngân Hà đêm Thất Tịch, mong yêu thương luôn trọn vẹn bên nhau.', '', '', '["🌙","⭐","💫","🌸"]', 7],
      ['card', 'Thiệp Sinh Nhật VIP Ép Kim', 'rounded', 'luxury', 45000, 'Sinh nhật', '#FFF9EC', '#D4A537', '', 'Thiệp ép kim vàng cao cấp kèm đặc quyền voucher VIP.', 'Happy Birthday VIP! Chúc mừng sinh nhật rực rỡ — cảm ơn bạn đã luôn đồng hành cùng LÀNH SKIN!', '', '', '["🎂","✨","🎁","💖"]', 8]
    ];
    for (const item of [...boxes, ...cards]) {
      await db.run(`
        INSERT INTO gift_catalog (
          item_type, name, shape, tier, price, occasion, default_color, ribbon_color,
          image_url, description, sample_wish, couplet_left, couplet_right, decor_preset_json, sort_order, is_active, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `, [...item, db.nowVn()]);
    }
  }
}

if (require.main === module) {
  (async () => {
    await db.initSchema();
    await seedIfEmpty();
    console.log(`Seed completed successfully (${db.dbMode}).`);
    process.exit(0);
  })().catch(err => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seedIfEmpty };
