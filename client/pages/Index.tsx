import { asset } from "@/lib/utils";
import { CSSProperties, Fragment, lazy, Suspense, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Preloader from "@/components/Preloader";
import PodiumBackdrop from "@/components/PodiumBackdrop";
import { initScrollScenes } from "@/lib/motion";
import { ArrowLeft, ChevronDown, Eye, Headphones, Menu, Search, ShieldCheck, Smartphone, Cpu, HardDrive, Camera, ScanFace, BatteryCharging, Layers, RefreshCw, CircleHelp, ShoppingBag, ShoppingBasket, UserRound, X } from "lucide-react";

const products = [
  { brand: "APPLE / ۰۱", name: "iPhone 16 Pro", detail: "۲۵۶ گیگابایت · تیتانیوم طبیعی", price: "۱۰۴٬۹۰۰٬۰۰۰", image: asset("/images/iphone.webp"), model: asset("/models/iphone.glb"), specs: [
      ["نمایشگر", "۶٫۳ اینچ Super Retina XDR (OLED) · ۱۲۰ هرتز ProMotion"],
      ["پردازنده", "Apple A18 Pro"],
      ["حافظه", "۲۵۶ گیگابایت · رم ۸ گیگابایت"],
      ["دوربین اصلی", "۴۸ + ۴۸ + ۱۲ مگاپیکسل · زوم نوری ۵×"],
      ["دوربین سلفی", "۱۲ مگاپیکسل"],
      ["باتری", "تا ۲۷ ساعت پخش ویدئو · USB-C"],
      ["بدنه", "تیتانیوم · مقاوم در برابر آب IP68"],
      ["سیستم‌عامل", "iOS 18"],
    ] },
  { brand: "SAMSUNG / ۰۲", name: "Galaxy S25 Ultra", detail: "۲۵۶ گیگابایت · تیتانیوم خاکستری", price: "۹۱٬۵۰۰٬۰۰۰", image: asset("/images/samsung.webp"), model: asset("/models/samsung-s25-ultra.glb"), specs: [
      ["نمایشگر", "۶٫۹ اینچ Dynamic AMOLED 2X · QHD+ · ۱۲۰ هرتز"],
      ["پردازنده", "Snapdragon 8 Elite for Galaxy"],
      ["حافظه", "۲۵۶ گیگابایت · رم ۱۲ گیگابایت"],
      ["دوربین اصلی", "۲۰۰ + ۵۰ + ۵۰ + ۱۰ مگاپیکسل · زوم نوری ۳× و ۵×"],
      ["دوربین سلفی", "۱۲ مگاپیکسل"],
      ["باتری", "۵۰۰۰ میلی‌آمپرساعت · شارژ ۴۵ وات"],
      ["بدنه", "قاب تیتانیوم · قلم S Pen · IP68"],
      ["سیستم‌عامل", "Android 15 · One UI 7"],
    ] },
  { brand: "XIAOMI / ۰۳", name: "Xiaomi 17 Pro Max", detail: "۵۱۲ گیگابایت · سبز تیره", price: "۸۹٬۹۰۰٬۰۰۰", image: asset("/images/xiaomi.webp"), model: asset("/models/xiaomi-17-pro-max.glb"), specs: [
      ["نمایشگر", "۶٫۹ اینچ LTPO OLED · 2K · ۱۲۰ هرتز + نمایشگر پشتی"],
      ["پردازنده", "Snapdragon 8 Elite Gen 5"],
      ["حافظه", "۵۱۲ گیگابایت · رم ۱۲ گیگابایت"],
      ["دوربین اصلی", "۵۰ + ۵۰ + ۵۰ مگاپیکسل · لنز Leica"],
      ["دوربین سلفی", "۵۰ مگاپیکسل"],
      ["باتری", "۷۵۰۰ میلی‌آمپرساعت · شارژ ۱۰۰ وات"],
      ["بدنه", "مقاوم در برابر آب و گرد و غبار IP68"],
      ["سیستم‌عامل", "HyperOS 3 (Android 16)"],
    ] },
];

const specIcons: Record<string, typeof Smartphone> = { "نمایشگر": Smartphone, "پردازنده": Cpu, "حافظه": HardDrive, "دوربین اصلی": Camera, "دوربین سلفی": ScanFace, "باتری": BatteryCharging, "بدنه": ShieldCheck, "سیستم‌عامل": Layers };
const NavIcon = ({ i }: { i: number }) => {
  const paths = [
    <><rect x="7" y="2.5" width="10" height="19" rx="2.6" /><path d="M10.5 18.5h3" /><circle cx="12" cy="5.7" r=".6" /></>,
    <><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="14" width="4" height="6.5" rx="1.6" /><rect x="17" y="14" width="4" height="6.5" rx="1.6" /></>,
    <><path d="M5 8h13" /><path d="M15 4.5 18.5 8 15 11.5" /><path d="M19 16H6" /><path d="M9 12.5 5.5 16 9 19.5" /></>,
    <><circle cx="12" cy="12" r="9" /><path d="M9.4 9.4a2.7 2.7 0 1 1 3.8 2.4c-.8.4-1.2 1-1.2 1.9" /><circle cx="12" cy="17" r=".5" /></>,
  ];
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[i % paths.length]}</svg>;
};
const fxOrigin = (e: { currentTarget: HTMLElement; clientX: number; clientY: number }) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--ox", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--oy", `${e.clientY - r.top}px`);
};
const navIcons = [Smartphone, Headphones, RefreshCw, CircleHelp];

const faqs = [
  { question: "چطور از اصالت گوشی مطمئن شوم؟", answer: "مشخصات، وضعیت رجیستری و اطلاعات ضمانت هر مدل را در صفحه محصول بررسی کن. اگر سؤالی داشتی، پیش از خرید از مشاور بپرس." },
  { question: "برای فروش گوشی فعلی‌ام از کجا شروع کنم؟", answer: "برای شروع، مشخصات و وضعیت گوشی خود را با مشاور ما در میان بگذار تا برای ارزیابی راهنمایی‌ات کنیم." },
  { question: "کدام لوازم جانبی با گوشی من سازگار است؟", answer: "مدل گوشی خود را با مشاور در میان بگذار تا لوازم جانبی سازگار با آن را به تو معرفی کنیم." },
];

const promises = [
  { icon: ShieldCheck, title: "اصالت، قبل از هر چیز", text: "اطلاعات شفاف کالا و ضمانت معتبر؛ برای خریدی بدون ابهام." },
  { icon: ShoppingBasket, title: "خرید با خیال راحت", text: "جزئیات سفارش و شرایط خرید را پیش از پرداخت مرور کن." },
  { icon: Headphones, title: "کنارت هستیم", text: "از مقایسه مدل‌ها تا انتخاب نهایی، روی راهنمایی تخصصی حساب کن." },
];

const navItems = [
  { id: "phones", label: "گوشی موبایل" },
  { id: "accessories", label: "لوازم جانبی" },
  { id: "trade", label: "فروش گوشی" },
  { id: "faq", label: "راهنمای خرید" },
];

const HeroPhones3D = lazy(() => import("@/components/HeroPhones3D"));
const PhoneViewer = lazy(() => import("@/components/PhoneViewer"));
const AirPodsScroll = lazy(() => import("@/components/AirPodsScroll"));

const delay = (i: number) => ({ "--i": i }) as CSSProperties;

function Lines({ lines, start = 0 }: { lines: string[]; start?: number }) {
  // every line is a mask; the words inside rise (and come into focus) one after another
  let n = 0;
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={line}>
          <span className="line" data-reveal="line" style={delay(start + i)}>
            <span>
              {line.split(" ").map((word, j, words) => (
                <Fragment key={j}>
                  <span className="w" style={{ "--w": n++ } as CSSProperties}>{word}</span>
                  {j < words.length - 1 && " "}
                </Fragment>
              ))}
            </span>
          </span>
          {i < lines.length - 1 && " "}
        </Fragment>
      ))}
    </>
  );
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export default function Index() {
  const [query, setQuery] = useState("");
  const [phone, setPhone] = useState<(typeof products)[number] | null>(null);
  const [full, setFull] = useState(false);
  useEffect(() => setFull(false), [phone]);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSearchOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [searchOpen]);
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".header");
    let raf = 0;
    const update = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const max = document.documentElement.scrollHeight - window.innerHeight; header?.style.setProperty("--p", String(max > 0 ? Math.min(1, window.scrollY / max) : 0)); }); };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => { window.removeEventListener("scroll", update); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => {
    if (!phone) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPhone(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [phone]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const navRef = useRef<HTMLElement>(null);
  const [hoverPill, setHoverPill] = useState<{ x: number; w: number } | null>(null);
  const [restPill, setRestPill] = useState<{ x: number; w: number } | null>(null);
  useEffect(() => {
    const calc = () => { const el = navRef.current?.querySelector<HTMLElement>("button.active"); setRestPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null); };
    calc();
    document.fonts?.ready.then(calc);
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, [active]);
  const filteredProducts = products.filter((product) => `${product.name} ${product.brand}`.toLowerCase().includes(query.toLowerCase().trim()));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    const observe = () => document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((el) => observer.observe(el));
    observe();
    const mutations = new MutationObserver(observe);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, []);

  useEffect(() => {
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); }),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    navItems.forEach(({ id }) => { const el = document.getElementById(id); if (el) spy.observe(el); });
    return () => spy.disconnect();
  }, []);

  useEffect(() => initScrollScenes(), []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>(".spotlight");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      el.style.setProperty("--my", `${event.clientY - rect.top}px`);
      // -1 … 1 across the element: drives the perspective tilt and the specular sheen of product cards
      el.style.setProperty("--rx", String(Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1))));
      el.style.setProperty("--ry", String(Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1))));
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const go = (id: string) => { setMenuOpen(false); scrollTo(id); };

  return (
    <div className="site" dir="rtl">
      <Preloader />
      <div className="scroll-progress" aria-hidden="true" />
      <div className="announcement" data-node-id="717:3">انتخابی دقیق. خریدی مطمئن. تجربه‌ای از brand3DA</div>
      <header className={scrolled ? "header scrolled" : "header"} data-node-id="717:4">
        <button className="wordmark" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>brand<b>3D</b>A</button>
        <nav ref={navRef} className={menuOpen ? "nav open" : "nav"} aria-label="منوی اصلی" onMouseLeave={() => setHoverPill(null)}>
          <span className="nav-pill" aria-hidden="true" style={(hoverPill ?? restPill) ? { transform: `translateX(${(hoverPill ?? restPill)!.x}px)`, width: (hoverPill ?? restPill)!.w, opacity: 1 } : undefined} />
          {navItems.map(({ id, label }, i) => {
            const Ico = navIcons[i % navIcons.length];
            const grab = (e: { currentTarget: HTMLElement }) => setHoverPill({ x: e.currentTarget.offsetLeft, w: e.currentTarget.offsetWidth });
            return (
              <button key={id} className={active === id ? "active" : undefined} aria-current={active === id ? "true" : undefined} onMouseEnter={grab} onFocus={grab} onClick={() => go(id)}>
                <Ico className="nav-ico" size={20} /><span className="roll" data-label={label}><span>{label}</span></span><ArrowLeft className="nav-arrow" size={18} />
              </button>
            );
          })}
          <div className="nav-extra">
            <button onClick={() => { setMenuOpen(false); setNotice("حساب کاربری به‌زودی در دسترس خواهد بود."); }}><UserRound size={18} /> حساب من</button>
            <button onClick={() => { setMenuOpen(false); setNotice("سبد خرید شما خالی است."); }}><ShoppingBag size={18} /> سبد خرید</button>
          </div>
        </nav>
        <div className="header-tools">
          <button className="icon-button search-toggle" aria-label="جستجو" onClick={() => setSearchOpen(true)}><Search size={19} /></button>
          <label className="search-box"><Search size={18} /><input aria-label="جستجوی گوشی" placeholder="جستجوی گوشی، برند و ..." value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value) scrollTo("phones"); }} /></label>
          <button className="icon-button fx-btn" aria-label="حساب کاربری" onMouseEnter={fxOrigin} onMouseMove={fxOrigin} onMouseLeave={fxOrigin} onClick={() => setNotice("حساب کاربری به‌زودی در دسترس خواهد بود.")}><span className="ico-roll"><span className="ico-track"><UserRound size={19} /><UserRound size={19} /></span></span></button>
          <button className="icon-button fx-btn" aria-label="سبد خرید" onMouseEnter={fxOrigin} onMouseMove={fxOrigin} onMouseLeave={fxOrigin} onClick={() => setNotice("سبد خرید شما خالی است.")}><span className="ico-roll"><span className="ico-track"><ShoppingBag size={19} /><ShoppingBag size={19} /></span></span></button>
          <button className="mobile-menu icon-button" aria-label={menuOpen ? "بستن منو" : "باز کردن منو"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span className="burger"><i /><i /></span></button>
        </div>
      </header>
      <nav className="bottom-nav" aria-label="منوی پایین">
        {navItems.map(({ id, label }, i) => (
          <button key={id} className={active === id ? "active" : undefined} aria-current={active === id ? "true" : undefined} onClick={() => go(id)}><NavIcon i={i} /><span>{label}</span></button>
        ))}
      </nav>
      {searchOpen && createPortal(
        <div className="search-sheet" onClick={() => setSearchOpen(false)}>
          <div className="search-panel" role="dialog" aria-modal="true" aria-label="جستجو" onClick={(e) => e.stopPropagation()}>
            <label className="search-field"><Search size={20} /><input autoFocus aria-label="جستجوی گوشی" placeholder="جستجوی گوشی، برند و ..." value={query} onChange={(e) => setQuery(e.target.value)} /><button type="button" aria-label="بستن" onClick={() => setSearchOpen(false)}><X size={18} /></button></label>
            <div className="search-results">
              {filteredProducts.length ? filteredProducts.map((p) => (
                <button key={p.name} onClick={() => { setSearchOpen(false); setPhone(p); }}><img src={p.image} alt="" width={56} height={52} /><span><strong dir="ltr">{p.name}</strong><em>{p.detail}</em></span><ArrowLeft size={17} /></button>
              )) : <p>محصولی برای «{query}» پیدا نشد.</p>}
            </div>
            <button className="pill black search-all" onClick={() => { setSearchOpen(false); go("phones"); }}><span>مشاهده در فهرست گوشی‌ها</span> <ArrowLeft size={17} /></button>
          </div>
        </div>, document.body)}

      <main>
        <section className="hero dark-section" data-node-id="717:5">
          <div className="hero-art" data-reveal="mask">
            <Suspense fallback={<div className="hero-3d" />}><HeroPhones3D /></Suspense>
          </div>
          <div className="hero-copy">
            <p className="eyebrow" data-reveal style={delay(1)}>BEYOND THE ORDINARY</p>
            <h1 data-scene="type"><Lines lines={["یک انتخاب فراتر", "از یک گوشی."]} start={2} /></h1>
            <p className="hero-description" data-reveal style={delay(4)}>تکنولوژی را در بهترین شکلش تجربه کن.<br />گوشی‌های منتخب و لوازم جانبی اصیل،<br />برای انتخابی که به آن اعتماد داری.</p>
            <div className="hero-actions" data-reveal style={delay(5)}>
              <button className="pill white" onClick={() => go("phones")}><span>کشف گوشی‌ها</span> <ArrowLeft size={17} /></button>
              <button className="text-link light" onClick={() => go("accessories")}>کاوش لوازم جانبی <ArrowLeft size={17} /></button>
            </div>
            <ul className="hero-promise">{["اصالت کالا", "مشاوره تخصصی", "خرید امن"].map((item, i) => <li key={item} data-reveal="pop" style={delay(6 + i)}>{item}</li>)}</ul>
          </div>
        </section>

        <section className="brand-index" data-node-id="717:6" data-depth="band">
          <p className="brand-intro" data-reveal>از برندهایی که می‌شناسی،<br />با اطمینانی که می‌خواهی.</p>
          <button data-reveal style={delay(1)} onClick={() => { setQuery("Xiaomi"); go("phones"); }}><strong>xiaomi</strong><span>هوشمندانه از شیائومی</span></button>
          <button data-reveal style={delay(2)} onClick={() => { setQuery("Samsung"); go("phones"); }}><strong className="samsung">SAMSUNG</strong><span>نوآوری سامسونگ</span></button>
          <button data-reveal style={delay(3)} onClick={() => { setQuery("Apple"); go("phones"); }}><strong>Apple</strong><span>منتخب‌های اپل</span></button>
        </section>

        <section className="products section-wrap" id="phones" data-node-id="717:7">
          <div className="section-heading">
            <div><h2 data-scene="type"><Lines lines={["انتخاب‌های امروز.", "همراهِ فردا."]} /></h2><p data-reveal style={delay(2)}>گوشی‌هایی که ارزش انتخاب دارند؛ از پرچم‌دار تا انتخاب اقتصادی.</p></div>
            <button className="text-link" data-reveal style={delay(3)} onClick={() => setQuery("")}>مشاهده همه گوشی‌ها <ArrowLeft size={17} /></button>
          </div>
          <div className="product-grid">
            {filteredProducts.map((product, i) => (
              <article className="product-card" key={product.name} data-reveal data-depth="card" style={delay(i)} onClick={() => setPhone(product)}>
                <div className="product-media spotlight">
                  <img src={product.image} alt={product.name} width={370} height={340} decoding="async" loading="lazy" />
                  <span className="product-quick"><Eye size={15} /> مشخصات و نمای ۳بعدی</span>
                </div>
                <div className="product-body">
                  <p className="product-brand" dir="ltr">{product.brand}</p>
                  <h3 dir="ltr">{product.name}</h3>
                  <p className="product-detail">{product.detail}</p>
                  <button className="product-price" onClick={(e) => { e.stopPropagation(); setPhone(product); }}>
                    <span><strong>{product.price}</strong> تومان</span>
                    <span className="product-arrow"><ArrowLeft size={18} /></span>
                  </button>
                </div>
              </article>
            ))}
          </div>
          {filteredProducts.length === 0 && <p className="empty-result">محصولی برای «{query}» پیدا نشد.</p>}
          {phone && createPortal(
            <div className="spec-overlay" onClick={() => setPhone(null)}>
              <div className={full ? "spec-modal expanded" : "spec-modal"} role="dialog" aria-modal="true" aria-label={phone.name} onClick={(e) => e.stopPropagation()}>
                <button className="spec-close" onClick={() => setPhone(null)} aria-label="بستن"><X size={20} /></button>
                <Suspense fallback={<div className="viewer" />}><PhoneViewer key={phone.model} url={phone.model} expanded={full} onToggle={() => setFull(!full)} /></Suspense>
                <div className="spec-info"><div className="spec-scroll">
                  <p className="product-brand" dir="ltr">{phone.brand}</p>
                  <h3 dir="ltr">{phone.name}</h3>
                  <p className="product-detail">{phone.detail}</p>
                  <dl>{phone.specs.map(([k, v]) => { const I = specIcons[k]; return (<div key={k}><dt>{I && <I size={15} />}{k}</dt><dd>{v}</dd></div>); })}</dl>
                  </div>
                  <div className="spec-price"><span><strong>{phone.price}</strong> تومان</span></div>
                </div>
              </div>
            </div>, document.body)}
        </section>

        <div className="accessories-track">
        <section className="accessories dark-section" id="accessories" data-node-id="717:8">
          <PodiumBackdrop />
          <div className="accessory-art" data-reveal="mask"><Suspense fallback={<div className="airpods-stage" />}><AirPodsScroll /></Suspense></div>
          <div className="accessory-copy">
            <p className="eyebrow" data-reveal>THE PERFECT COMPANIONS</p>
            <h2 data-scene="type"><Lines lines={["جزئیات کوچک.", "تفاوت بزرگ."]} start={1} /></h2>
            <p data-reveal style={delay(3)}>از صدایی که غرقش می‌شوی تا شارژی که همراهت می‌ماند؛ لوازم جانبی را به اندازه گوشی‌ات جدی بگیر.</p>
            <button className="pill white" data-reveal style={delay(4)} onClick={() => setNotice("مجموعه لوازم جانبی به‌زودی در دسترس خواهد بود.")}><span>کشف لوازم جانبی</span> <ArrowLeft size={17} /></button>
            <ul className="accessory-tags">{["صدا", "شارژ", "محافظت"].map((item, i) => <li key={item} data-reveal="pop" style={delay(5 + i)}>{item}</li>)}</ul>
          </div>
        </section>
        </div>

        <section className="trade section-wrap spotlight" id="trade" data-node-id="717:9" data-reveal="panel" data-depth="panel">
          <div className="trade-heading">
            <h2 data-scene="type"><Lines lines={["یک شروع تازه،", "برای گوشی بعدی تو."]} start={1} /></h2>
            <p data-reveal style={delay(3)}>گوشی فعلی‌ات را برای ارزیابی معرفی کن؛ <br />مسیر ارتقا از یک گفت‌وگوی شفاف شروع می‌شود.</p>
          </div>
          <div className="trade-step" dir="ltr">
            <span dir="rtl" data-reveal style={delay(2)}>معرفی، ارزیابی، ارتقا</span>
            <p dir="rtl" data-reveal style={delay(3)}>گوشی امروزت، قدم اولِ انتخاب فرداست.</p>
            <button className="pill black" data-reveal style={delay(4)} onClick={() => go("faq")}><span>درخواست ارزیابی گوشی</span> <ArrowLeft size={17} /></button>
          </div>
        </section>

        <section className="promise section-wrap" data-node-id="717:10">
          <h2 data-scene="type"><Lines lines={["اعتماد، در تمام جزئیات."]} /></h2>
          <div className="promise-grid">
            {promises.map(({ icon: Icon, title, text }, i) => (
              <div className="promise-card spotlight" key={title} data-reveal data-depth="promise" style={delay(i + 1)}><span className="promise-icon"><Icon /></span><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
        </section>

        <section className="faq section-wrap" id="faq" data-node-id="717:11">
          <div className="faq-heading">
            <h2 data-scene="type"><Lines lines={["قبل از انتخاب،", "بیشتر بدان."]} /></h2>
            <p data-reveal style={delay(2)}>پاسخ روشن، بخشی از یک خرید مطمئن است.</p>
            <button className="text-link" data-reveal style={delay(3)} onClick={() => setNotice("مشاوره تخصصی به‌زودی در دسترس خواهد بود.")}>گفت‌وگو با مشاور <ArrowLeft size={17} /></button>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => {
              const open = openFaq === index;
              return (
                <div className={open ? "faq-item open" : "faq-item"} key={faq.question} data-reveal style={delay(index + 1)}>
                  <button onClick={() => setOpenFaq(open ? null : index)} aria-expanded={open}><span className="faq-q">{faq.question}</span><span className="faq-icon"><ChevronDown size={18} /></span></button>
                  <div className="faq-answer"><div><p>{faq.answer}</p></div></div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="footer" data-node-id="714:5336">
        <div className="footer-top">
          <div className="footer-brand" data-reveal><strong>brand3DA</strong><p>تکنولوژی خوب، انتخابی مطمئن.<br />همراهی برای گوشی و<br />همراه زندگی.</p></div>
          <div data-reveal style={delay(1)}><h3>کشف محصولات</h3><button onClick={() => go("phones")}>گوشی اپل</button><button onClick={() => go("phones")}>گوشی سامسونگ</button><button onClick={() => go("phones")}>گوشی شیائومی</button><button onClick={() => go("accessories")}>لوازم جانبی</button></div>
          <div data-reveal style={delay(2)}><h3>راهنمای brand3DA</h3><button onClick={() => go("faq")}>درباره ما</button><button onClick={() => go("faq")}>راهنمای خرید</button><button onClick={() => go("faq")}>شرایط خرید و بازگشت</button><button onClick={() => go("faq")}>حریم خصوصی</button></div>
          <div data-reveal style={delay(3)}><h3>یک سؤال خوب داری؟</h3><p>قبل از خرید گفت‌وگو کنیم.</p><button className="footer-cta" onClick={() => go("faq")}>ارتباط با پشتیبانی <ArrowLeft size={15} /></button></div>
        </div>
        <div className="footer-line"><span>© تمام حقوق محفوظ است — brand3DA</span></div>
        <div className="footer-giant" aria-hidden="true" data-reveal="giant" data-depth="giant">brand3DA</div>
        <a className="footer-credit" href="https://taksquad.com/" target="_blank" rel="noopener noreferrer">
          <span>ساخته شده توسط</span>
          <img src={asset("/images/tak-logo.webp")} alt="TAK" width={480} height={127} loading="lazy" decoding="async" />
        </a>
      </footer>
      <a className="wa-fab" href="https://wa.me/989961760280" target="_blank" rel="noopener noreferrer" aria-label="مشاوره در واتساپ">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
        <span>مشاوره</span>
      </a>
      {notice && <div className="notice" role="status"><span>{notice}</span><button aria-label="بستن" onClick={() => setNotice("")}><X size={16} /></button></div>}
    </div>
  );
}
