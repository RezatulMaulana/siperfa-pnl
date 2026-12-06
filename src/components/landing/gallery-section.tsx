import Image from "next/image";
import { galleryItems } from "./landing-data";

export default function GallerySection() {
  return (
    <section
      aria-labelledby="fasilitas-title"
      className="landing-section landing-gallery"
      id="fasilitas"
    >
      <div className="landing-wrap">
        <div className="landing-gallery__head">
          <div className="landing-gallery__intro">
            <p className="landing-eyebrow">Fasilitas</p>
            <h2 id="fasilitas-title">Ruang dan fasilitas kampus</h2>
          </div>
          <p className="landing-gallery__note">
            Ilustrasi fasilitas sebagai gambaran visual, bukan dokumentasi
            lokasi SIPERFA-PNL.
          </p>
        </div>

        <div className="landing-gallery__grid">
          {galleryItems.map((item) => (
            <figure className="landing-gallery__item" key={item.src}>
              <div className="landing-gallery__frame">
                <Image
                  alt={item.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 33vw"
                  src={item.src}
                />
              </div>
              <figcaption>{item.alt}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
