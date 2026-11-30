import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function CraftPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="max-w-2xl">
        <p className="font-mono text-[12px] text-[#b4532a]">Studio &amp; Materials</p>
        <h1
          className="mt-3 text-[36px] font-normal leading-[1.1] tracking-[-0.02em] text-[#1f1b16] sm:text-[48px]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Built from raw clay, timber, and brass
        </h1>
        <p className="mt-4 text-[16px] leading-[1.65] text-[#5e554a]">
          Kiln &amp; Form produces small-batch architectural objects designed to improve
          with handling. Nothing is coated in synthetic lacquer or plastic resin—every
          surface settles naturally into its environment.
        </p>
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        <div className="rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
          <img
            src="/images/prod-dinnerware.jpg"
            alt="Cone 10 vitrified stoneware"
            className="aspect-[3/4] w-full rounded-[10px] object-cover"
          />
          <h2 className="mt-5 text-[18px] font-medium text-[#1f1b16]">
            Cone 10 stoneware
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5e554a]">
            High-iron Oregon clay bodies fired to 1,300 °C in gas reduction kilns. Dense,
            low-porosity walls resist chipping and hold heat cleanly through long meals.
          </p>
        </div>

        <div className="rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
          <img
            src="/images/prod-tray.jpg"
            alt="American walnut and quartersawn white oak"
            className="aspect-[3/4] w-full rounded-[10px] object-cover"
          />
          <h2 className="mt-5 text-[18px] font-medium text-[#1f1b16]">
            Oiled hardwood
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5e554a]">
            Kiln-dried American walnut and white oak milled in Vermont, sanded to 320 grit,
            and conditioned with food-safe tung oil and raw beeswax.
          </p>
        </div>

        <div className="rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
          <img
            src="/images/prod-candlestick.jpg"
            alt="Turned solid unlacquered brass"
            className="aspect-[3/4] w-full rounded-[10px] object-cover"
          />
          <h2 className="mt-5 text-[18px] font-medium text-[#1f1b16]">
            Unlacquered brass
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5e554a]">
            Machined from solid C360 bar stock with weighted bases. Left raw so fingerprints
            and air quietly deepen its tone over months of daily lighting and pouring.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#1f1b16]/8 bg-[#efe9df]/60 px-6 py-6 sm:px-8">
        <div>
          <h3 className="text-[16px] font-medium text-[#1f1b16]">
            Looking for a specific batch or custom dining set
          </h3>
          <p className="mt-1 text-[14px] text-[#5e554a]">
            Explore current studio inventory ready to ship within 48 hours.
          </p>
        </div>
        <Link
          to="/#catalog"
          className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24]"
        >
          <span>Shop the collection</span>
          <ArrowRight size={15} strokeWidth={1.5} />
        </Link>
      </div>
    </main>
  );
}
