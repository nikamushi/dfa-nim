import { ArrowRight, History, ScanLine, Waypoints } from 'lucide-react'
import { Link } from 'react-router'
import { StateRail } from '../../components/dfa/state-rail'
import { Badge } from '../../components/ui/badge'
import { buttonClasses } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { STATE_NAMES } from '../../lib/trace'

const features = [
  {
    icon: ScanLine,
    title: 'Validator NIM',
    description:
      'Kirim NIM mentah ke backend. DFA memeriksa 13 digit ASCII tanpa trim dan tanpa normalisasi.',
  },
  {
    icon: Waypoints,
    title: 'Simulator DFA',
    description:
      'Putar ulang trace langkah demi langkah dalam mode manual atau otomatis, lengkap dengan state aktif.',
  },
  {
    icon: History,
    title: 'Riwayat sesi',
    description:
      'Setiap validasi tersimpan pada sesi anonim. Cari, filter, buka detail trace, lalu hapus jika perlu.',
  },
]

export function LandingPage() {
  const allStates = new Set<string>(STATE_NAMES)

  return (
    <div className="flex flex-col gap-14">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
        <div>
          <p className="inline-block border-2 border-black bg-cyan px-2 py-1 text-xs font-bold uppercase tracking-widest">
            Validasi NIM · Deterministic Finite Automata
          </p>
          <h1 className="mt-4 text-h1 font-extrabold leading-[1.05] sm:text-display">
            Tiga belas digit.
            <br />
            <span className="bg-primary px-2 text-white">Satu perjalanan state.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base">
            DFA-NIM memeriksa apakah NIM berisi tepat 13 digit ASCII, lalu menampilkan setiap
            transisi state yang dilalui. Keputusan validasi dibuat di backend n8n; frontend hanya
            merender trace.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/validator" className={buttonClasses('primary')}>
              Mulai Validasi <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link to="/dosen/login" className={buttonClasses('outline')}>
              Login Dosen
            </Link>
          </div>
          <dl className="mt-8 grid grid-cols-3 gap-3 border-t-2 border-black pt-4 text-sm">
            <div>
              <dt className="font-bold">Alfabet</dt>
              <dd className="font-mono">0–9</dd>
            </div>
            <div>
              <dt className="font-bold">State</dt>
              <dd className="font-mono">15</dd>
            </div>
            <div>
              <dt className="font-bold">Panjang</dt>
              <dd className="font-mono">tepat 13</dd>
            </div>
          </dl>
        </div>

        <Card className="bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-widest">Ilustrasi trace</p>
            <Badge tone="success">Accepted</Badge>
          </div>
          <p className="mt-3 break-all font-mono text-xl font-bold tracking-wide">
            2411102441317
          </p>
          <div className="mt-4">
            <StateRail active="q13" visited={allStates} compact />
          </div>
        </Card>
      </section>

      <section aria-labelledby="fitur-heading" className="flex flex-col gap-4">
        <h2 id="fitur-heading" className="text-h2 font-extrabold">
          Tiga bagian utama
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <Card key={feature.title} className="flex flex-col gap-2">
                <Icon aria-hidden className="size-6" />
                <h3 className="text-h4 font-bold">{feature.title}</h3>
                <p className="text-sm">{feature.description}</p>
              </Card>
            )
          })}
        </div>
      </section>

      <section
        aria-labelledby="dfa-heading"
        className="grid gap-6 border-t-2 border-black pt-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
      >
        <div>
          <h2 id="dfa-heading" className="text-h2 font-extrabold">
            DFA dalam satu paragraf
          </h2>
          <p className="mt-3 text-sm">
            Deterministis berarti setiap state hanya memiliki satu tujuan untuk setiap karakter.
            DFA-NIM mulai di <span className="font-mono font-bold">q0</span>, menambah satu state
            untuk setiap digit, menerima input di <span className="font-mono font-bold">q13</span>,
            dan berhenti di dead state <span className="font-mono font-bold">qE</span> saat menemui
            karakter non-digit atau digit ke-14.
          </p>
          <Link to="/panduan" className={buttonClasses('secondary', 'mt-4')}>
            Baca panduan lengkap
          </Link>
        </div>
        <Card className="bg-white">
          <p className="text-xs font-bold uppercase tracking-widest">Definisi formal</p>
          <p className="mt-2 break-all font-mono text-sm">
            M = (Q, Σ, δ, q0, F)
          </p>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            <li>
              <span className="font-mono font-bold">Q</span> = {'{q0, q1, …, q13, qE}'}
            </li>
            <li>
              <span className="font-mono font-bold">Σ</span> = {'{0, 1, …, 9}'}
            </li>
            <li>
              <span className="font-mono font-bold">δ(qi, d)</span> = q(i+1) untuk digit
            </li>
            <li>
              <span className="font-mono font-bold">q0</span> = initial state
            </li>
            <li>
              <span className="font-mono font-bold">F</span> = {'{q13}'}
            </li>
          </ul>
        </Card>
      </section>
    </div>
  )
}
