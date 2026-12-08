import { Link } from 'react-router'
import { StateRail } from '../../components/dfa/state-rail'
import { PageHeader } from '../../components/shared/page-header'
import { buttonClasses } from '../../components/ui/button'
import { Card, CardTitle } from '../../components/ui/card'
import { STATE_NAMES } from '../../lib/trace'

const examples = [
  { input: '2411102441317', result: 'Accepted', state: 'q13' },
  { input: '0011102441317', result: 'Accepted', state: 'q13' },
  { input: '241110244131', result: 'Rejected', state: 'q12' },
  { input: '24111024413177', result: 'Rejected', state: 'qE' },
  { input: '24111024A1317', result: 'Rejected', state: 'qE' },
  { input: '(kosong)', result: 'Rejected', state: 'q0' },
  { input: '1234567890123␣', result: 'Rejected', state: 'qE' },
]

export function DfaGuidePage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Panduan"
        title="DFA-NIM"
        description="Materi singkat mengenai Deterministic Finite Automata yang dipakai aplikasi ini."
        actions={
          <Link to="/validator" className={buttonClasses('primary')}>
            Coba validator
          </Link>
        }
      />

      <section className="flex flex-col gap-3" aria-labelledby="pengertian">
        <h2 id="pengertian" className="text-h2 font-extrabold">
          1. Pengertian DFA
        </h2>
        <p className="max-w-3xl text-sm">
          Deterministic Finite Automata adalah model komputasi dengan jumlah state terbatas. Pada
          setiap langkah, DFA membaca satu karakter dan berpindah ke tepat satu state berikutnya.
          Karena transisinya deterministik, hasil akhir untuk sebuah input selalu sama.
        </p>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="formal">
        <h2 id="formal" className="text-h2 font-extrabold">
          2. Definisi formal 5-tuple
        </h2>
        <Card className="bg-white">
          <p className="break-all font-mono text-base font-bold">M = (Q, Σ, δ, q0, F)</p>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            <li>
              <span className="font-mono font-bold">Q</span> — himpunan state:{' '}
              <span className="font-mono">{'{q0, q1, …, q13, qE}'}</span>
            </li>
            <li>
              <span className="font-mono font-bold">Σ</span> — alfabet:{' '}
              <span className="font-mono">{'{0, 1, 2, 3, 4, 5, 6, 7, 8, 9}'}</span>
            </li>
            <li>
              <span className="font-mono font-bold">δ</span> — fungsi transisi
            </li>
            <li>
              <span className="font-mono font-bold">q0</span> — initial state
            </li>
            <li>
              <span className="font-mono font-bold">F</span> — himpunan accepting state:{' '}
              <span className="font-mono">{'{q13}'}</span>
            </li>
          </ul>
        </Card>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="state">
        <h2 id="state" className="text-h2 font-extrabold">
          3. Himpunan state
        </h2>
        <div className="border-2 border-black bg-white p-4 shadow-sm">
          <StateRail active="q0" visited={new Set<string>([STATE_NAMES[0]])} />
        </div>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          <li>
            <span className="font-mono font-bold">q0</span> — initial state sebelum karakter
            pertama.
          </li>
          <li>
            <span className="font-mono font-bold">q1</span> sampai{' '}
            <span className="font-mono font-bold">q12</span> — state setelah membaca 1 sampai 12
            digit.
          </li>
          <li>
            <span className="font-mono font-bold">q13</span> — accepting state setelah 13 digit.
          </li>
          <li>
            <span className="font-mono font-bold">qE</span> — dead state.
          </li>
        </ul>
        <p className="text-sm">Jumlah state: 15.</p>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="transisi">
        <h2 id="transisi" className="text-h2 font-extrabold">
          4. Alfabet dan fungsi transisi
        </h2>
        <p className="max-w-3xl text-sm">
          Alfabet formal berisi digit 0–9. Input aplikasi dapat memuat karakter lain; karakter di
          luar alfabet langsung menuju dead state.
        </p>
        <div className="overflow-x-auto border-2 border-black bg-white shadow-sm">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <caption className="sr-only">Aturan fungsi transisi</caption>
            <thead>
              <tr>
                <th scope="col" className="border-b-2 border-black bg-black px-3 py-2 text-xs font-bold uppercase text-white">
                  State saat ini
                </th>
                <th scope="col" className="border-b-2 border-black bg-black px-3 py-2 text-xs font-bold uppercase text-white">
                  Input
                </th>
                <th scope="col" className="border-b-2 border-black bg-black px-3 py-2 text-xs font-bold uppercase text-white">
                  State berikutnya
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border-b px-3 py-2 font-mono">q0–q12</td>
                <td className="border-b px-3 py-2 font-mono">digit 0–9</td>
                <td className="border-b px-3 py-2 font-mono">state berikutnya</td>
              </tr>
              <tr>
                <td className="border-b px-3 py-2 font-mono">q0–q12</td>
                <td className="border-b px-3 py-2 font-mono">non-digit</td>
                <td className="border-b px-3 py-2 font-mono">qE</td>
              </tr>
              <tr>
                <td className="border-b px-3 py-2 font-mono">q13</td>
                <td className="border-b px-3 py-2 font-mono">karakter apa pun</td>
                <td className="border-b px-3 py-2 font-mono">qE</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-mono">qE</td>
                <td className="px-3 py-2 font-mono">karakter apa pun</td>
                <td className="px-3 py-2 font-mono">qE</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="peran">
        <h2 id="peran" className="text-h2 font-extrabold">
          5. Initial, accepting, dan dead state
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardTitle className="font-mono">q0</CardTitle>
            <p className="mt-2 text-sm">
              Initial state. Proses selalu dimulai di sini, termasuk untuk input kosong.
            </p>
          </Card>
          <Card className="bg-success">
            <CardTitle className="font-mono">q13</CardTitle>
            <p className="mt-2 text-sm">
              Accepting state. Tepat 13 digit berakhir di sini dan hasilnya Accepted.
            </p>
          </Card>
          <Card className="bg-danger">
            <CardTitle className="font-mono">qE</CardTitle>
            <p className="mt-2 text-sm">
              Dead state. Karakter non-digit atau karakter ke-14 menghentikan proses di sini.
            </p>
          </Card>
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="diagram">
        <h2 id="diagram" className="text-h2 font-extrabold">
          6. Diagram state DFA-NIM
        </h2>
        <p className="max-w-3xl text-sm">
          q0 sampai q13 berurutan untuk setiap digit. Garis putus-putus menandakan cabang ke dead
          state qE, yang memiliki self-loop untuk semua karakter.
        </p>
        <div className="border-2 border-black bg-white p-4 shadow-sm">
          <StateRail active="q0" visited={new Set<string>([STATE_NAMES[0]])} />
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="contoh">
        <h2 id="contoh" className="text-h2 font-extrabold">
          7. Contoh validasi
        </h2>
        <div className="overflow-x-auto border-2 border-black bg-white shadow-sm">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <caption className="sr-only">Contoh input dan hasil DFA</caption>
            <thead>
              <tr>
                <th scope="col" className="border-b-2 border-black bg-black px-3 py-2 text-xs font-bold uppercase text-white">
                  Input
                </th>
                <th scope="col" className="border-b-2 border-black bg-black px-3 py-2 text-xs font-bold uppercase text-white">
                  Hasil
                </th>
                <th scope="col" className="border-b-2 border-black bg-black px-3 py-2 text-xs font-bold uppercase text-white">
                  State akhir
                </th>
              </tr>
            </thead>
            <tbody>
              {examples.map((example) => (
                <tr key={example.input} className="hover:bg-background">
                  <td className="border-b px-3 py-2 break-all font-mono">{example.input}</td>
                  <td className="border-b px-3 py-2">{example.result}</td>
                  <td className="border-b px-3 py-2 font-mono">{example.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs">
          Spasi tidak dihapus. Input yang mengandung spasi ditolak dengan alasan
          NON_DIGIT_CHARACTER.
        </p>
      </section>
    </div>
  )
}
