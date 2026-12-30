import { Info } from 'lucide-react'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Voltar } from '@/components/ui/voltar'
import avisoDaFoursquare from '@/lib/foursquare-notice.txt?raw'

const linkDeTexto = 'font-semibold text-brand-text underline underline-offset-4'

const fontes = [
  {
    nome: 'Meta',
    licenca: 'CDLA-Permissive-2.0',
    textoDaLicenca: '/licencas/cdla-permissive-2.0.html',
    paginaDaLicenca: 'https://cdla.dev/permissive-2-0/',
  },
  {
    nome: 'Microsoft',
    licenca: 'CDLA-Permissive-2.0',
    textoDaLicenca: '/licencas/cdla-permissive-2.0.html',
    paginaDaLicenca: 'https://cdla.dev/permissive-2-0/',
  },
  {
    nome: 'Foursquare',
    licenca: 'Apache-2.0',
    textoDaLicenca: '/licencas/apache-2.0.html',
    paginaDaLicenca: 'https://www.apache.org/licenses/LICENSE-2.0',
  },
  {
    nome: 'AllThePlaces',
    licenca: 'CC0-1.0',
    paginaDaLicenca: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
]

export function FontesDosDadosPage() {
  return (
    <main id="conteudo" className="flex min-h-dvh flex-col bg-background px-(--margem) pb-12 text-foreground">
      <TopoColorido comVoltar className="lg:-mt-0 lg:-mr-(--margem) lg:-ml-(--margem) lg:pt-10 lg:pr-(--margem) lg:pl-(--margem)">
        <div className="mx-auto flex w-full max-w-[45rem] flex-col">
          <Voltar padrao="/" />
          <h1 className="mt-6 text-[length:min(2.5rem,11vw)] leading-tight font-extrabold tracking-[-0.035em] wrap-anywhere lg:text-5xl">
            Fontes dos dados
          </h1>
          <p className="mt-4 max-w-prose text-lg">
            Parte dos restaurantes do Tastebook pode vir de dados abertos do{' '}
            <a href="https://overturemaps.org" className="font-semibold text-topo-texto underline underline-offset-4">
              Overture Maps
            </a>
            , conferidos pela nossa equipe antes de aparecer aqui.
          </p>
        </div>
      </TopoColorido>

      <div className="mx-auto flex w-full max-w-[45rem] flex-col gap-8 pt-8">
        <Alert>
          <Info aria-hidden="true" />
          <p>
            Os dados foram alterados em 29/12/2026: selecionamos locais de Palmas, adaptamos o tipo de comida, o bairro e o CEP, e a equipe
            pode corrigir as informações.
          </p>
        </Alert>

        <section aria-labelledby="fontes-titulo" className="flex flex-col gap-3">
          <h2 id="fontes-titulo" className="text-[1.375rem] leading-tight font-bold">
            Fontes e licenças
          </h2>
          <Card>
            <ul className="divide-y divide-border">
              {fontes.map((fonte) => (
                <li key={fonte.nome} className="flex flex-col gap-1 px-4 py-4">
                  <p className="font-semibold">{fonte.nome}</p>
                  <p>Licença {fonte.licenca}</p>
                  <p className="flex flex-wrap gap-x-4 gap-y-1">
                    {fonte.textoDaLicenca && (
                      <a href={fonte.textoDaLicenca} className="flex min-h-11 items-center">
                        <span className={linkDeTexto}>Texto da licença</span>
                      </a>
                    )}
                    <a href={fonte.paginaDaLicenca} className="flex min-h-11 items-center">
                      <span className={linkDeTexto}>Página oficial</span>
                    </a>
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section aria-labelledby="notice-titulo" className="flex flex-col gap-3">
          <h2 id="notice-titulo" className="text-[1.375rem] leading-tight font-bold">
            Aviso da Foursquare
          </h2>
          <p>Texto original do NOTICE, em inglês, como a licença Apache-2.0 pede:</p>
          <pre lang="en" className="rounded-2xl bg-card p-4 font-sans text-base leading-relaxed whitespace-pre-wrap wrap-anywhere text-card-foreground">
            {avisoDaFoursquare}
          </pre>
        </section>
      </div>
    </main>
  )
}
