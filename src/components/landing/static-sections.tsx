import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandWordmark } from "./brand-mark";
import {
  heroImage,
  navItems,
  roleCards,
  serviceCards,
  workflowSteps,
} from "./landing-data";
import StatsSection from "./stats-section";

export function AboutSection() {
  return (
    <section
      aria-labelledby="tentang-title"
      className="lp-section lp-section--white lp-about"
      id="tentang"
    >
      <div className="lp-wrap lp-about__grid" data-reveal="">
        <div className="lp-about__heading">
          <p className="lp-eyebrow">TENTANG SIPERFA-PNL</p>
          <h2 className="lp-serif-h2" id="tentang-title">
            Tata Kelola Pengaduan Fasilitas yang Terstruktur
          </h2>
        </div>

        <div className="lp-about__body">
          <p>
            SIPERFA-PNL merupakan sistem informasi resmi untuk penyampaian
            pengaduan serta pemantauan pemeliharaan fasilitas di lingkungan
            Politeknik Negeri Lhokseumawe. Sistem ini menyatukan pencatatan
            kondisi sarana, pelaporan civitas akademika, hingga dokumentasi
            penanganan di lapangan.
          </p>
          <p>
            Setiap laporan yang masuk diproses melalui tahapan yang jelas oleh
            admin dan teknisi dengan bukti foto sebelum dan sesudah perbaikan,
            sehingga mahasiswa dan dosen dapat menelusuri perkembangan setiap
            tindak lanjut secara terbuka.
          </p>
          <div className="lp-about__cta">
            <a className="lp-btn lp-btn--navy" href="#alur">
              Pelajari Alur Pengaduan
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function WorkflowAndServicesSection() {
  return (
    <section
      aria-labelledby="alur-title"
      className="lp-section lp-section--white lp-process"
      id="alur"
    >
      <div className="lp-wrap">
        <header className="lp-center-head" data-reveal="">
          <p className="lp-eyebrow">PROSES &amp; LAYANAN</p>
          <h2 className="lp-serif-h2" id="alur-title">
            Alur Layanan Pengaduan
          </h2>
        </header>

        {/* SECTION E — Service Process Timeline */}
        <ol
          aria-label="Tahapan layanan pengaduan SIPERFA-PNL"
          className="lp-timeline"
          data-timeline=""
        >
          {workflowSteps.map(({ icon: Icon, step, title, description }, index) => (
            <li
              className="lp-timeline__item"
              data-reveal-item=""
              key={step}
              style={{ "--step-index": index } as React.CSSProperties}
            >
              <div className="lp-timeline__circle" aria-hidden="true">
                <Icon size={22} strokeWidth={1.75} />
              </div>
              <div className="lp-timeline__content">
                <span className="lp-timeline__step">Tahap {step}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* SECTION F — 3 Landscape Service Image Cards */}
        <div className="lp-services-block" id="layanan">
          <div className="lp-services-block__head" data-reveal="">
            <p className="lp-eyebrow">LAYANAN UTAMA</p>
            <h3 className="lp-serif-h3">
              Tiga Pilar Layanan Informasi dan Pengaduan
            </h3>
          </div>

          <div className="lp-service-cards">
            {serviceCards.map((card, index) => (
              <article
                className="lp-service-card"
                data-reveal=""
                key={card.title}
                style={{ "--reveal-delay": `${index * 90}ms` } as React.CSSProperties}
              >
                <div className="lp-service-card__media">
                  <Image
                    alt={card.imageAlt}
                    className="lp-service-card__img"
                    height={500}
                    sizes="(max-width: 767px) 100vw, 33vw"
                    src={card.image}
                    width={800}
                  />
                  <div className="lp-service-card__label-bar">
                    <h4>{card.title}</h4>
                  </div>
                </div>
                <div className="lp-service-card__body">
                  <p>{card.description}</p>
                  <Link className="lp-text-cta" href={card.ctaHref}>
                    <span>{card.ctaLabel}</span>
                    <ArrowRight aria-hidden="true" size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <p className="lp-visual-note">
            Catatan visual: ilustrasi kartu di atas menggambarkan ruang lingkup
            layanan fasilitas kampus pada sistem SIPERFA-PNL.
          </p>
        </div>
      </div>
    </section>
  );
}

export function VisionAndStatsSection() {
  return (
    <section
      aria-labelledby="visi-title"
      className="lp-section lp-section--ivory lp-vision"
      id="visi"
    >
      <div className="lp-wrap">
        {/* SECTION G — Institutional Vision */}
        <div className="lp-vision__grid" data-reveal="">
          <figure className="lp-vision__media">
            <div className="lp-vision__frame">
              <Image
                alt={heroImage.alt}
                className="lp-vision__image"
                height={heroImage.height}
                sizes="(max-width: 900px) 100vw, 46vw"
                src={heroImage.src}
                width={heroImage.width}
              />
            </div>
            <figcaption className="lp-vision__badge">
              POLITEKNIK NEGERI LHOKSEUMAWE
            </figcaption>
          </figure>

          <div className="lp-vision__copy">
            <p className="lp-eyebrow">TUJUAN &amp; KOMITMEN LAYANAN</p>
            <h2 className="lp-serif-h2" id="visi-title">
              Transparansi Pemeliharaan Sarana Kampus
            </h2>
            <p>
              SIPERFA-PNL dibangun untuk mendukung lingkungan belajar dan kerja
              yang terawat di Politeknik Negeri Lhokseumawe melalui pencatatan
              kendala fasilitas yang terpusat, akurat, dan mudah ditelusuri.
            </p>
            <p>
              Dengan keterhubungan langsung antara pelapor, pengelola fasilitas,
              dan teknisi lapangan, setiap pengaduan memiliki jejak status yang
              jelas beserta dokumentasi kondisi sebelum dan sesudah penanganan.
            </p>
            <p className="lp-vision__signature">
              SIPERFA-PNL, Politeknik Negeri Lhokseumawe
            </p>
          </div>
        </div>

        {/* SECTION H — Verified System Statistics */}
        <StatsSection />
      </div>
    </section>
  );
}

export function RolesGallerySection() {
  return (
    <section
      aria-labelledby="peran-title"
      className="lp-section lp-section--white lp-roles"
      id="peran"
    >
      <div className="lp-wrap">
        <header className="lp-center-head" data-reveal="">
          <p className="lp-eyebrow">AKTOR SISTEM</p>
          <h2 className="lp-serif-h2" id="peran-title">
            Peran Civitas dalam SIPERFA-PNL
          </h2>
        </header>

        <div className="lp-roles-grid">
          {roleCards.map((item, index) => (
            <article
              className="lp-role-card"
              data-reveal=""
              key={item.role}
              style={{ "--reveal-delay": `${index * 80}ms` } as React.CSSProperties}
            >
              <div className="lp-role-card__media">
                <Image
                  alt={item.imageAlt}
                  className="lp-role-card__img"
                  height={600}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  src={item.image}
                  width={800}
                />
              </div>
              <div className="lp-role-card__plate">
                <h3>{item.role}</h3>
                <p className="lp-role-card__sub">{item.subtitle}</p>
                <p className="lp-role-card__desc">{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ActionCtaSection() {
  return (
    <section
      aria-labelledby="cta-title"
      className="lp-cta-band"
    >
      <div className="lp-wrap lp-cta-band__grid">
        <div className="lp-cta-band__media">
          <Image
            alt={heroImage.alt}
            className="lp-cta-band__img"
            height={heroImage.height}
            sizes="(max-width: 767px) 100vw, 320px"
            src={heroImage.src}
            width={heroImage.width}
          />
        </div>

        <div className="lp-cta-band__copy">
          <h2 className="lp-serif-h2 lp-serif-h2--light" id="cta-title">
            Mulai Gunakan SIPERFA-PNL
          </h2>
          <p>
            Akses layanan informasi dan pengaduan fasilitas kampus melalui satu
            sistem.
          </p>
          <div className="lp-cta-band__actions">
            <Link className="lp-btn lp-btn--ivory" href="/login">
              Masuk ke SIPERFA
            </Link>
            <Link className="lp-btn lp-btn--ghost-light" href="/register">
              Daftar Akun Mahasiswa
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap">
        <div className="lp-footer__grid">
          <div className="lp-footer__brand">
            <Link className="lp-footer__brand-link" href="#beranda">
              <BrandWordmark size="md" tone="light" />
            </Link>
            <p className="lp-footer__desc">
              Sistem Informasi Pengaduan dan Pemeliharaan Fasilitas Kampus
              Politeknik Negeri Lhokseumawe untuk mendukung layanan sarana yang
              terdokumentasi dan terpantau.
            </p>
          </div>

          <div className="lp-footer__cols">
            <div>
              <h3>Tentang</h3>
              <ul>
                {navItems.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    <a href={item.href}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3>Layanan</h3>
              <ul>
                {navItems.slice(3).map((item) => (
                  <li key={item.id}>
                    <a href={item.href}>{item.label}</a>
                  </li>
                ))}
                <li>
                  <a href="#statistik">Struktur Sistem</a>
                </li>
              </ul>
            </div>

            <div>
              <h3>Akses Akun</h3>
              <ul>
                <li>
                  <Link href="/login">Masuk ke SIPERFA</Link>
                </li>
                <li>
                  <Link href="/register">Daftar Akun Mahasiswa</Link>
                </li>
                <li className="lp-footer__inst">
                  Politeknik Negeri Lhokseumawe
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="lp-footer__base">
          <p>
            &copy; {new Date().getFullYear()} SIPERFA-PNL. Politeknik Negeri
            Lhokseumawe.
          </p>
          <p>Sistem Informasi Fasilitas dan Pengaduan Kampus</p>
        </div>
      </div>
    </footer>
  );
}
