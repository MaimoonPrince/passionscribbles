// Stands in for a cover or course photo until admin has one: the title on one of the brand colours,
// underlined with Maimoon's pen stroke. Decoration: the same title is always written next to it.
const TONES = ['bg-blush', 'bg-lilac', 'bg-mint', 'bg-sun']

export function TitleCover({ title }: { title: string }) {
  const tone = TONES[[...title].reduce((n, c) => n + c.codePointAt(0)!, 0) % TONES.length]
  return (
    <div aria-hidden className={`flex aspect-[4/3] flex-col justify-center overflow-hidden rounded-card p-6 text-ink sm:p-8 ${tone}`}>
      <span className="text-balance text-[clamp(1.375rem,2.4vw,1.75rem)] font-extrabold leading-tight">{title}</span>
      <span className="swash mt-3 bg-ink" />
    </div>
  )
}
