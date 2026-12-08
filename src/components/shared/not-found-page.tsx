import { Link } from 'react-router'
import { buttonClasses } from '../ui/button'

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-start gap-4">
      <p className="border-2 border-black bg-danger px-2 py-1 text-xs font-bold uppercase tracking-widest">
        404
      </p>
      <h1 className="text-h1 font-extrabold">Halaman tidak ditemukan</h1>
      <p className="text-sm">
        Alamat yang dibuka tidak tersedia. Periksa kembali tautan atau kembali ke halaman utama.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link to="/" className={buttonClasses('primary')}>
          Kembali ke beranda
        </Link>
        <Link to="/validator" className={buttonClasses('outline')}>
          Buka validator
        </Link>
      </div>
    </section>
  )
}
