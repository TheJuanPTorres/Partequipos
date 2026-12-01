// Plantilla Partequipos para los entregables (PDF). Rojo de marca #e5242d, tinta #100f0f.
// La usa scripts/entregables/generar.mjs; no se edita a mano en cada documento.
#let rojo = rgb("#e5242d")
#let tinta = rgb("#100f0f")
#let gris = rgb("#6b6b6b")
#let suave = rgb("#f4f4f4")

#let documento(
  titulo: "",
  subtitulo: "",
  version: "",
  fecha: "",
  autor: "",
  commit: "",
  cambios: (),
  cuerpo,
) = {
  set document(title: titulo, author: autor)
  set text(font: ("Inter", "Arial"), size: 10.5pt, lang: "es", fill: tinta)
  set par(justify: false, leading: 0.7em, spacing: 1.1em)

  // PORTADA
  page(margin: 0pt, header: none, footer: none)[
    #rect(width: 100%, height: 9cm, fill: tinta)[
      #pad(x: 2.2cm, top: 2.2cm)[
        #image("marca/logo.png", width: 6cm, alt: "Logotipo de Partequipos")
      ]
    ]
    #rect(width: 100%, height: 0.35cm, fill: rojo)
    #pad(x: 2.2cm, top: 1.6cm)[
      #text(size: 30pt, weight: "bold", fill: tinta)[#titulo]
      #v(0.4cm)
      #text(size: 14pt, fill: gris)[#subtitulo]
      #v(2.2cm)
      #set text(size: 10.5pt)
      #grid(
        columns: (3.2cm, 1fr),
        row-gutter: 0.45cm,
        text(fill: gris)[Versión], [#version],
        text(fill: gris)[Fecha], [#fecha],
        text(fill: gris)[Autor], [#autor],
        text(fill: gris)[Código fuente], [Partequipos, revisión #commit],
      )
    ]
  ]

  // CONTROL DE CAMBIOS
  page(margin: (x: 2.2cm, y: 2.4cm), header: none, footer: none)[
    #text(size: 16pt, weight: "bold")[Control de cambios]
    #v(0.5cm)
    #table(
      columns: (2.2cm, 3cm, 1fr, 3.5cm),
      stroke: 0.5pt + rgb("#d8d8d8"),
      inset: 7pt,
      fill: (_, y) => if y == 0 { tinta } else { none },
      table.header(
        text(fill: white, weight: "bold")[Versión],
        text(fill: white, weight: "bold")[Fecha],
        text(fill: white, weight: "bold")[Qué cambió],
        text(fill: white, weight: "bold")[Autor],
      ),
      ..cambios.flatten(),
    )
  ]

  // CUERPO
  set page(
    paper: "a4",
    margin: (x: 2.2cm, top: 2.6cm, bottom: 2.4cm),
    header: context {
      if counter(page).get().first() > 2 {
        set text(size: 8.5pt, fill: gris)
        grid(
          columns: (1fr, auto),
          [Partequipos · #titulo], [Versión #version],
        )
        v(-0.3em)
        line(length: 100%, stroke: 0.6pt + rojo)
      }
    },
    footer: context {
      if counter(page).get().first() > 2 {
        set text(size: 8.5pt, fill: gris)
        line(length: 100%, stroke: 0.4pt + rgb("#d8d8d8"))
        v(-0.3em)
        grid(
          columns: (1fr, auto),
          [Documento regenerable: #fecha · revisión #commit],
          [Página #counter(page).display()],
        )
      }
    },
  )
  set heading(numbering: "1.1")
  show heading.where(level: 1): it => {
    pagebreak(weak: true)
    v(0.2cm)
    block(below: 0.9cm)[
      #text(size: 20pt, weight: "bold", fill: tinta)[
        #if it.numbering != none [#counter(heading).display() #h(0.3em)]
        #it.body
      ]
      #v(-0.1cm)
      #line(length: 2.2cm, stroke: 2.5pt + rojo)
    ]
  }
  show heading.where(level: 2): it => block(above: 1.4em, below: 0.7em)[
    #text(size: 14pt, weight: "bold")[#counter(heading).display() #h(0.2em) #it.body]
  ]
  show heading.where(level: 3): it => block(above: 1.1em, below: 0.5em)[
    #text(size: 11.5pt, weight: "bold", fill: rojo)[#it.body]
  ]
  show link: set text(fill: rojo)
  show raw.where(block: false): it => box(
    fill: suave, inset: (x: 3pt), outset: (y: 3pt), radius: 2pt, text(size: 9.5pt, it),
  )
  show raw.where(block: true): it => block(
    fill: suave, inset: 9pt, radius: 3pt, width: 100%, text(size: 9pt, it),
  )

  // Notas y avisos: las citas en bloque se pintan como recuadro.
  show quote.where(block: true): it => block(
    fill: rgb("#fdecec"),
    stroke: (left: 3pt + rojo),
    inset: (x: 12pt, y: 9pt),
    width: 100%,
    radius: (right: 3pt),
    it.body,
  )
  show figure.where(kind: image): it => block(breakable: false, width: 100%)[
    #align(center)[
      #box(stroke: 0.6pt + rgb("#d0d0d0"), radius: 3pt, clip: true, it.body)
      #v(0.25em)
      #text(size: 8.5pt, fill: gris)[#it.caption]
    ]
  ]
  show figure.where(kind: table): set block(breakable: true)
  set table(
    stroke: 0.5pt + rgb("#d8d8d8"),
    inset: 6pt,
    fill: (_, y) => if y == 0 { suave } else { none },
  )
  show table.cell.where(y: 0): set text(weight: "bold")

  // ÍNDICE
  page(header: none, footer: none)[
    #text(size: 20pt, weight: "bold")[Índice]
    #v(0.2cm)
    #line(length: 2.2cm, stroke: 2.5pt + rojo)
    #v(0.6cm)
    #outline(title: none, depth: 2, indent: 1em)
  ]

  cuerpo
}
