import Image from "next/image";
import Link from "next/link";
import { heroImage } from "./landing-data";

export default function HeroSection() {
  return (
    <section
      aria-labelledby="hero-title"
      className="lp-hero"
      id="beranda"
    >
      <div className="lp-hero__media">
        <Image
          alt={heroImage.alt}
          className="lp-hero__image"
          height={heroImage.height}
          priority
          sizes="100vw"
          src={heroImage.src}
          width={heroImage.width}
        />
      </div>

      <div className="lp-wrap lp-hero__bridge-wrap">
        <div className="lp-hero__bridge">
          <p className="lp-eyebrow">
            SISTEM INFORMASI FASILITAS DAN PENGADUAN
          </p>
          <h1 className="lp-hero__title" id="hero-title">
            Fasilitas Kampus, Lebih Mudah Diakses dan Dikelola.
          </h1>
          <p className="lp-hero__desc">
            SIPERFA-PNL menyediakan layanan informasi dan pengaduan fasilitas
            kampus yang membantu civitas akademika menyampaikan kebutuhan serta
            memantau tindak lanjut secara terstruktur.
          </p>
          <div className="lp-hero__actions">
            <Link className="lp-btn lp-btn--navy" href="/login">
              Masuk ke SIPERFA
            </Link>
            <a className="lp-btn lp-btn--outline" href="#layanan">
              Kenali Layanan
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
