import { useState } from 'react';
import { Link } from 'react-router-dom';
import { subscribeNewsletter } from '../lib/api.ts';

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await subscribeNewsletter(email);
      setStatus({ ok: true, text: res.message });
      if (!res.alreadySubscribed) setEmail('');
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to subscribe.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="mt-20 border-t border-[#1f1b16]/8 bg-[#efe9df]/55">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="md:col-span-4">
          <div className="flex items-center gap-2.5 text-[#1f1b16]">
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 16V9a6 6 0 0 1 12 0v7"
                stroke="#1f1b16"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path d="M2.5 16h15" stroke="#b4532a" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span className="text-[16px] font-medium tracking-[-0.015em]">
              Kiln &amp; Form
            </span>
          </div>
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-[#5e554a]">
            Small-batch stoneware ceramics, oiled American hardwood, and solid unlacquered
            brass crafted in Portland and Vermont for quiet daily rituals.
          </p>
          <p className="mt-4 font-mono text-[12px] text-[#7b7266]">
            Portland Kiln · 418 SE Alder St
          </p>
        </div>

        <div className="md:col-span-2">
          <h3 className="text-[13px] font-medium text-[#1f1b16]">Objects</h3>
          <ul className="mt-3 space-y-2 text-[14px] text-[#5e554a]">
            <li>
              <Link to="/?category=tableware#catalog" className="hover:text-[#1f1b16]">
                Tableware
              </Link>
            </li>
            <li>
              <Link to="/?category=tea-coffee#catalog" className="hover:text-[#1f1b16]">
                Tea &amp; coffee
              </Link>
            </li>
            <li>
              <Link to="/?category=wood-brass#catalog" className="hover:text-[#1f1b16]">
                Wood &amp; brass
              </Link>
            </li>
            <li>
              <Link
                to="/?category=lighting-textiles#catalog"
                className="hover:text-[#1f1b16]"
              >
                Lighting &amp; textiles
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h3 className="text-[13px] font-medium text-[#1f1b16]">Studio</h3>
          <ul className="mt-3 space-y-2 text-[14px] text-[#5e554a]">
            <li>
              <Link to="/craft" className="hover:text-[#1f1b16]">
                Materials &amp; care
              </Link>
            </li>
            <li>
              <Link to="/orders" className="hover:text-[#1f1b16]">
                Order lookup
              </Link>
            </li>
            <li>
              <Link to="/saved" className="hover:text-[#1f1b16]">
                Saved objects
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-[#1f1b16]">
                Shopping bag
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <h3 className="text-[13px] font-medium text-[#1f1b16]">Kiln dispatches</h3>
          <p className="mt-3 text-[14px] leading-relaxed text-[#5e554a]">
            Notes when fresh kiln firings unload, plus 10% off your first order.
          </p>
          <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              aria-label="Newsletter email address"
              className="h-10 flex-1 rounded-[8px] border border-[#1f1b16]/12 bg-[#fdfbf7] px-3 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-[8px] bg-[#1f1b16] px-4 text-[14px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24] disabled:opacity-50"
            >
              Join
            </button>
          </form>
          {status && (
            <p
              className={`mt-2 text-[13px] ${
                status.ok ? 'text-[#16a34a]' : 'text-[#dc2626]'
              }`}
            >
              {status.text}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-[#1f1b16]/8 px-4 py-5 text-center text-[12px] text-[#7b7266] sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 sm:flex-row">
          <span>© 2026 Kiln &amp; Form Studio</span>
          <span>Free shipping over $150.00 · 30-day studio returns</span>
        </div>
      </div>
    </footer>
  );
}
