#!/usr/bin/env node
import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
)
const fontsDirectory = path.join(packageRoot, "src", "fonts")

interface FontFace {
  file: string
  url: string
}

interface FontFamily {
  faces: FontFace[]
  family: string
  licence: string
  slug: string
  version: string
}

// Every family here is SIL Open Font License 1.1, which is what makes shipping
// the binaries inside this package legal. Each one's licence lands beside its
// files as <slug>.OFL.txt, and both the packed tarball and `deckard eject theme`
// carry the licence wherever the woff2 files go.
//
// The urls are the pinned files behind the Google Fonts CSS API, latin and
// latin-ext, requested without the optical size axis where that axis costs more
// than it earns. Roboto Serif is the one exception: its latin file is a single
// instance, the narrowest width at the largest optical size.
//
// One directory for seven families, because two themes share JetBrains Mono and
// two share IBM Plex Mono, and a deck should download one copy either way. Only
// the faces a theme's stylesheet names are ever fetched by a browser.
//
// Re-run this after bumping a version, then commit the woff2 files. Nothing
// calls a font host at render time.
const families: FontFamily[] = [
  {
    faces: [
      {
        file: "archivo-latin.woff2",
        url: "https://fonts.gstatic.com/s/archivo/v25/k3kPo8UDI-1M0wlSV9XAw6lQkqWY8Q82sLydOxKsv4Rn.woff2",
      },
      {
        file: "archivo-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/archivo/v25/k3kPo8UDI-1M0wlSV9XAw6lQkqWY8Q82sLyTOxKsv4RnUPU.woff2",
      },
      {
        file: "archivo-900-latin.woff2",
        url: "https://fonts.gstatic.com/s/archivo/v25/k3kPo8UDI-1M0wlSV9XA35FckqWY8Q-ftrydOxKsv4Rn.woff2",
      },
      {
        file: "archivo-900-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/archivo/v25/k3kPo8UDI-1M0wlSV9XA35FckqWY8Q-ftryTOxKsv4RnUPU.woff2",
      },
    ],
    family: "Archivo",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/archivo/OFL.txt",
    slug: "archivo",
    version: "v25",
  },
  {
    faces: [
      {
        file: "azeret-mono-latin.woff2",
        url: "https://fonts.gstatic.com/s/azeretmono/v21/3XFuErsiyJsY9O_Gepph-HHhZfn23vRK.woff2",
      },
      {
        file: "azeret-mono-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/azeretmono/v21/3XFuErsiyJsY9O_Gepph-HHvZfn23vRKV0U.woff2",
      },
    ],
    family: "Azeret Mono",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/azeretmono/OFL.txt",
    slug: "azeret-mono",
    version: "v21",
  },
  {
    faces: [
      {
        file: "barlow-latin.woff2",
        url: "https://fonts.gstatic.com/s/barlow/v13/7cHpv4kjgoGqM7E_DMs5.woff2",
      },
      {
        file: "barlow-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/barlow/v13/7cHpv4kjgoGqM7E_Ass52Hs.woff2",
      },
      {
        file: "barlow-600-latin.woff2",
        url: "https://fonts.gstatic.com/s/barlow/v13/7cHqv4kjgoGqM7E30-8s51os.woff2",
      },
      {
        file: "barlow-600-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/barlow/v13/7cHqv4kjgoGqM7E30-8s6VospT4.woff2",
      },
    ],
    family: "Barlow",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/OFL.txt",
    slug: "barlow",
    version: "v13",
  },
  {
    faces: [
      {
        file: "barlow-semi-condensed-500-latin.woff2",
        url: "https://fonts.gstatic.com/s/barlowsemicondensed/v16/wlpigxjLBV1hqnzfr-F8sEYMB0Yybp0mudRfi6m_B2sl.woff2",
      },
      {
        file: "barlow-semi-condensed-500-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/barlowsemicondensed/v16/wlpigxjLBV1hqnzfr-F8sEYMB0Yybp0mudRfi6m_CWslu50.woff2",
      },
    ],
    family: "Barlow Semi Condensed",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/barlowsemicondensed/OFL.txt",
    slug: "barlow-semi-condensed",
    version: "v16",
  },
  {
    faces: [
      {
        file: "bricolage-grotesque-latin.woff2",
        url: "https://fonts.gstatic.com/s/bricolagegrotesque/v9/3y9K6as8bTXq_nANBjzKo3IeZx8z6up5BeSl9D4dj_x9PpZBMlGIInHWVyNJ.woff2",
      },
      {
        file: "bricolage-grotesque-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/bricolagegrotesque/v9/3y9K6as8bTXq_nANBjzKo3IeZx8z6up5BeSl9D4dj_x9PpZBMlGGInHWVyNJtvI.woff2",
      },
    ],
    family: "Bricolage Grotesque",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/OFL.txt",
    slug: "bricolage-grotesque",
    version: "v9",
  },
  {
    faces: [
      {
        file: "cormorant-garamond-latin.woff2",
        url: "https://fonts.gstatic.com/s/cormorantgaramond/v21/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtKky2F7g.woff2",
      },
      {
        file: "cormorant-garamond-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/cormorantgaramond/v21/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYp3tKky2F7i6C.woff2",
      },
      {
        file: "cormorant-garamond-italic-latin.woff2",
        url: "https://fonts.gstatic.com/s/cormorantgaramond/v21/co3ZmX5slCNuHLi8bLeY9MK7whWMhyjYrEtImSqn7B6D.woff2",
      },
      {
        file: "cormorant-garamond-italic-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/cormorantgaramond/v21/co3ZmX5slCNuHLi8bLeY9MK7whWMhyjYrEtGmSqn7B6DxjY.woff2",
      },
    ],
    family: "Cormorant Garamond",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/cormorantgaramond/OFL.txt",
    slug: "cormorant-garamond",
    version: "v21",
  },
  {
    faces: [
      {
        file: "dm-mono-latin.woff2",
        url: "https://fonts.gstatic.com/s/dmmono/v16/aFTU7PB1QTsUX8KYthqQBK6PYK0.woff2",
      },
      {
        file: "dm-mono-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/dmmono/v16/aFTU7PB1QTsUX8KYthSQBK6PYK3EXw.woff2",
      },
      {
        file: "dm-mono-500-latin.woff2",
        url: "https://fonts.gstatic.com/s/dmmono/v16/aFTR7PB1QTsUX8KYvumzEYOtbYf-Vlg.woff2",
      },
      {
        file: "dm-mono-500-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/dmmono/v16/aFTR7PB1QTsUX8KYvumzEY2tbYf-Vlh3uA.woff2",
      },
    ],
    family: "DM Mono",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/dmmono/OFL.txt",
    slug: "dm-mono",
    version: "v16",
  },
  {
    faces: [
      {
        file: "doto-900-latin.woff2",
        url: "https://fonts.gstatic.com/s/doto/v3/t5tJIRMbNJ6TQG7Il_EKPqP9zTnvqqGNcuvLMt1JIphFkeWuyE-TnLx5gssJ.woff2",
      },
      {
        file: "doto-900-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/doto/v3/t5tJIRMbNJ6TQG7Il_EKPqP9zTnvqqGNcuvLMt1JIphFkeWuxk-TnLx5gssJ20o.woff2",
      },
    ],
    family: "Doto",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/doto/OFL.txt",
    slug: "doto",
    version: "v3",
  },
  {
    faces: [
      {
        file: "ibm-plex-mono-latin.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexmono/v20/-F63fjptAgt5VM-kVkqdyU8n1i8q131nj-o.woff2",
      },
      {
        file: "ibm-plex-mono-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexmono/v20/-F63fjptAgt5VM-kVkqdyU8n1iEq131nj-otFQ.woff2",
      },
      {
        file: "ibm-plex-mono-500-latin.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexmono/v20/-F6qfjptAgt5VM-kVkqdyU8n3twJwlBFgsAXHNk.woff2",
      },
      {
        file: "ibm-plex-mono-500-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexmono/v20/-F6qfjptAgt5VM-kVkqdyU8n3twJwl5FgsAXHNlYzg.woff2",
      },
    ],
    family: "IBM Plex Mono",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/OFL.txt",
    slug: "ibm-plex-mono",
    version: "v20",
  },
  {
    faces: [
      {
        file: "ibm-plex-sans-latin.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexsans/v23/zYXzKVElMYYaJe8bpLHnCwDKr932-G7dytD-Dmu1syxeKYbSB4Zh.woff2",
      },
      {
        file: "ibm-plex-sans-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexsans/v23/zYXzKVElMYYaJe8bpLHnCwDKr932-G7dytD-Dmu1syxQKYbSB4ZhRNU.woff2",
      },
    ],
    family: "IBM Plex Sans",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexsans/OFL.txt",
    slug: "ibm-plex-sans",
    version: "v23",
  },
  {
    faces: [
      {
        file: "ibm-plex-serif-latin.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexserif/v20/jizDREVNn1dOx-zrZ2X3pZvkTiUf2zcZiVbJ.woff2",
      },
      {
        file: "ibm-plex-serif-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexserif/v20/jizDREVNn1dOx-zrZ2X3pZvkTiUR2zcZiVbJsNo.woff2",
      },
      {
        file: "ibm-plex-serif-600-latin.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexserif/v20/jizAREVNn1dOx-zrZ2X3pZvkTi3A_yI0q1vjitOh.woff2",
      },
      {
        file: "ibm-plex-serif-600-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/ibmplexserif/v20/jizAREVNn1dOx-zrZ2X3pZvkTi3A_yI6q1vjitOh3oc.woff2",
      },
    ],
    family: "IBM Plex Serif",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexserif/OFL.txt",
    slug: "ibm-plex-serif",
    version: "v20",
  },
  {
    faces: [
      {
        file: "jetbrains-mono-latin.woff2",
        url: "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwgknk-4.woff2",
      },
      {
        file: "jetbrains-mono-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPx7cwgknk-6nFg.woff2",
      },
    ],
    family: "JetBrains Mono",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/OFL.txt",
    slug: "jetbrains-mono",
    version: "v24",
  },
  {
    faces: [
      {
        file: "jost-latin.woff2",
        url: "https://fonts.gstatic.com/s/jost/v20/92zatBhPNqw73oTd4jQmfxI.woff2",
      },
      {
        file: "jost-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/jost/v20/92zatBhPNqw73ord4jQmfxIC7w.woff2",
      },
    ],
    family: "Jost",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/jost/OFL.txt",
    slug: "jost",
    version: "v20",
  },
  {
    faces: [
      {
        file: "manrope-latin.woff2",
        url: "https://fonts.gstatic.com/s/manrope/v20/xn7gYHE41ni1AdIRggexSvfedN4.woff2",
      },
      {
        file: "manrope-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/manrope/v20/xn7gYHE41ni1AdIRggmxSvfedN62Zw.woff2",
      },
    ],
    family: "Manrope",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/OFL.txt",
    slug: "manrope",
    version: "v20",
  },
  {
    faces: [
      {
        file: "newsreader-latin.woff2",
        url: "https://fonts.gstatic.com/s/newsreader/v26/cY9VfjOCX1hbuyalUrK49dLac06G1ZGsZBtoBAbNJYQ5ayZC.woff2",
      },
      {
        file: "newsreader-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/newsreader/v26/cY9VfjOCX1hbuyalUrK49dLac06G1ZGsZBtoBAbDJYQ5ayZCzn4.woff2",
      },
      {
        file: "newsreader-italic-latin.woff2",
        url: "https://fonts.gstatic.com/s/newsreader/v26/cY9XfjOCX1hbuyalUrK439vogqC9yFZCYg7oRZaLFYYzbARA_n8.woff2",
      },
      {
        file: "newsreader-italic-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/newsreader/v26/cY9XfjOCX1hbuyalUrK439vogqC9yFZCYg7oRZaLFYgzbARA_n8IsQ.woff2",
      },
    ],
    family: "Newsreader",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/newsreader/OFL.txt",
    slug: "newsreader",
    version: "v26",
  },
  {
    faces: [
      {
        file: "outfit-latin.woff2",
        url: "https://fonts.gstatic.com/s/outfit/v15/QGYvz_MVcBeNP4NJtEtqUYLknw.woff2",
      },
      {
        file: "outfit-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/outfit/v15/QGYvz_MVcBeNP4NJuktqUYLkn8BJ.woff2",
      },
    ],
    family: "Outfit",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/outfit/OFL.txt",
    slug: "outfit",
    version: "v15",
  },
  {
    faces: [
      {
        file: "roboto-serif-800-latin.woff2",
        url: "https://fonts.gstatic.com/s/robotoserif/v18/R71RjywflP6FLr3gZx7K8UyuXDs9zVwDmXCb8lxYgmuii32UGoVldX7kg_jL4-3sMM_kB_qXyEXTJQCFLH5-_bcElqoql6B8ANxaV4jcFw.woff2",
      },
      {
        file: "roboto-serif-800-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/robotoserif/v18/R71RjywflP6FLr3gZx7K8UyuXDs9zVwDmXCb8lxYgmuii32UGoVldX7kg_jL4-3sMM_kB_qXyEXTJQCFLH5-_bcElqoql658ANxaV4jcFyRM.woff2",
      },
    ],
    family: "Roboto Serif",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/robotoserif/OFL.txt",
    slug: "roboto-serif",
    version: "v18",
  },
  {
    faces: [
      {
        file: "saira-latin.woff2",
        url: "https://fonts.gstatic.com/s/saira/v23/memjYa2wxmKQyPMrZX79wwYZQMhsreSLiIvS.woff2",
      },
      {
        file: "saira-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/saira/v23/memjYa2wxmKQyPMrZX79wwYZQMhsreSLhovSZSk.woff2",
      },
    ],
    family: "Saira",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/saira/OFL.txt",
    slug: "saira",
    version: "v23",
  },
  {
    faces: [
      {
        file: "schibsted-grotesk-latin.woff2",
        url: "https://fonts.gstatic.com/s/schibstedgrotesk/v7/Jqz55SSPQuCQF3t8uOwiUL-taUTtap9GayojdSFO.woff2",
      },
      {
        file: "schibsted-grotesk-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/schibstedgrotesk/v7/Jqz55SSPQuCQF3t8uOwiUL-taUTtap9IayojdSFOd1I.woff2",
      },
    ],
    family: "Schibsted Grotesk",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/schibstedgrotesk/OFL.txt",
    slug: "schibsted-grotesk",
    version: "v7",
  },
  {
    faces: [
      {
        file: "space-mono-latin.woff2",
        url: "https://fonts.gstatic.com/s/spacemono/v17/i7dPIFZifjKcF5UAWdDRYEF8RXi4EwQ.woff2",
      },
      {
        file: "space-mono-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/spacemono/v17/i7dPIFZifjKcF5UAWdDRYE98RXi4EwSsbg.woff2",
      },
      {
        file: "space-mono-700-latin.woff2",
        url: "https://fonts.gstatic.com/s/spacemono/v17/i7dMIFZifjKcF5UAWdDRaPpZUFWaHi6WZ3Q.woff2",
      },
      {
        file: "space-mono-700-latin-ext.woff2",
        url: "https://fonts.gstatic.com/s/spacemono/v17/i7dMIFZifjKcF5UAWdDRaPpZUFuaHi6WZ3S_Yg.woff2",
      },
    ],
    family: "Space Mono",
    licence:
      "https://raw.githubusercontent.com/google/fonts/main/ofl/spacemono/OFL.txt",
    slug: "space-mono",
    version: "v17",
  },
]

async function download(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    },
  })

  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`)
  }

  return Buffer.from(await response.arrayBuffer())
}

async function fetchFace(face: FontFace): Promise<void> {
  const body = await download(face.url)

  fs.writeFileSync(path.join(fontsDirectory, face.file), body)
  process.stdout.write(`${face.file} ${body.length}\n`)
}

async function fetchLicence(entry: FontFamily): Promise<void> {
  const licence = await download(entry.licence)
  const file = `${entry.slug}.OFL.txt`

  fs.writeFileSync(path.join(fontsDirectory, file), licence)
  process.stdout.write(`${file} ${entry.family} ${entry.version}\n`)
}

fs.mkdirSync(fontsDirectory, { recursive: true })

await Promise.all(
  families.flatMap((entry) => [
    ...entry.faces.map(fetchFace),
    fetchLicence(entry),
  ])
)
