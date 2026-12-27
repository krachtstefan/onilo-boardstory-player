import { t } from "@/i18n";
import { CheckIcon, MinusIcon } from "lucide-react";
import { Sample, Samples, Section } from "./sample";

/** Every color in docs/reference/Designgrundlagen_Onilo.pdf and what became of it. */
const guideColors = [
  {
    hex: "#58a8c3",
    name: "Primärfarbe",
    used: true,
    note: "Kante unter den Tasten. Für Text und Symbole zu hell (2,69:1 auf Weiß), dafür gibt es primary.",
  },
  {
    hex: "#4dbfdb",
    name: "Zweites Blau",
    used: false,
    note: "Auch zu hell für Text und Symbole (2,14:1 auf Weiß).",
  },
  {
    hex: "#eafbfe",
    name: "Hellblau",
    used: true,
    note: "Seite, Bedienfeld im Player, ausgewählte Bewertung und Hover für Lehrkräfte.",
  },
  { hex: "#ffffff", name: "Weiß", used: true, note: "Karten, Dialog, Tasten und Eingabefelder." },
  {
    hex: "#333333",
    name: "Dunkelgrau",
    used: true,
    note: "Text und Fokusrahmen. Der Leitfaden beschriftet das Feld fälschlich mit #FFFFFF.",
  },
  {
    hex: "#ef7b3c",
    name: "Primärorange",
    used: false,
    note: "Zu hell für den Fortschritt (2,77:1 auf Weiß, nötig sind 3:1).",
  },
  {
    hex: "#f26521",
    name: "Kräftiges Orange",
    used: true,
    note: "Abgespielter Teil der Zeitleiste (3,15:1 auf Weiß).",
  },
  { hex: "#fdc426", name: "Gelb", used: true, note: "Aktuelles Kapitel und „Abgeben“." },
];

/** Colors the guide doesn't have, by token. */
const ownColors = [
  {
    names: ["primary", "primary-hover"],
    note: "Die Primärfarbe, abgedunkelt für Buttons, Symbole und Überschriften. Weißer Text darauf erreicht 5,74:1. Überschriften sind im Leitfaden dunkelgrau und hier bewusst blau.",
  },
  {
    names: ["record", "destructive"],
    note: "Rot für Aufnehmen und Löschen. Der Leitfaden hat kein Rot.",
  },
  {
    names: ["accent-strong", "key-pressed", "chapter-preview"],
    note: "Weitere helle Blautöne für Hover, gedrückte Tasten, Vorschau und Rahmen.",
  },
  {
    names: ["pending", "submit-hover"],
    note: "Gelbtöne für „Offen“ und „Abgeben“ unter der Maus.",
  },
  {
    names: ["muted-foreground", "disabled-foreground", "wave-idle"],
    note: "Grau und Graublau für Nebentext, Gesperrtes und die Tonspur.",
  },
  {
    names: ["avatar-heaven", "avatar-fire", "avatar-honey"],
    note: "Helle Töne hinter den Tieren der Kinder.",
  },
];

const colors = {
  "Flächen und Text": [
    "background",
    "card",
    "foreground",
    "muted-foreground",
    "placeholder",
    "border",
    "divider",
    "input",
    "ring",
    "scrim",
  ],
  Aktionen: [
    "primary",
    "primary-hover",
    "primary-pressed",
    "primary-depth",
    "primary-foreground",
    "accent",
    "accent-strong",
    "destructive",
    "destructive-soft",
    "destructive-pressed",
    "destructive-depth",
    "disabled",
    "disabled-foreground",
    "disabled-icon",
    "disabled-border",
  ],
  Player: [
    "key-depth",
    "key-pressed",
    "progress",
    "chapter",
    "chapter-preview",
    "record",
    "record-depth",
    "submit",
    "submit-hover",
    "wave-idle",
  ],
  Lehrkräfte: [
    "row-hover",
    "pending",
    "pending-border",
    "avatar-honey",
    "avatar-heaven",
    "avatar-fire",
    "avatar-sky",
    "avatar-stone",
  ],
};

/** Each style with words and the color from where the screens use it. */
const typeStyles = [
  {
    style: "type-headline text-primary",
    text: t("home.headline"),
    use: "Überschrift der Startseite",
  },
  {
    style: "type-title text-primary",
    text: "Der Mond macht Pause",
    use: "Titel der Geschichte im Player",
  },
  {
    style: "type-chapter text-muted-foreground",
    text: "Das Geheimnis",
    use: "Kapitel über dem Video",
  },
  { style: "type-control", text: "Abspielen", use: "Tasten, „Mehr“ und Aufnahmestatus" },
  { style: "type-time", text: "2:58", use: "Zeiten neben der Zeitleiste" },
  { style: "type-timer", text: "0:22", use: "Laufende Aufnahme" },
  { style: "type-heading text-primary", text: "Aufnahmen", use: "Seitentitel für Lehrkräfte" },
  { style: "type-dialog-title", text: "Aufnahme von Emil", use: "Titel im Dialog" },
  { style: "type-section-title", text: "Bewertung", use: "Überschriften im Dialog" },
  { style: "type-body", text: "Emil liest schon sehr flüssig.", use: "Eingabefelder" },
  { style: "type-action", text: "Bewertung speichern", use: "Buttons für Lehrkräfte" },
  {
    style: "type-small text-muted-foreground",
    text: "Bewertung und Notiz werden den Kindern im Player nicht angezeigt.",
    use: "Tabelle und Hinweise",
  },
  { style: "type-small-strong", text: "Öffnen", use: "Navigation, Tabellenkopf, Status" },
  { style: "type-caption text-muted-foreground", text: "Aufgenommen am", use: "Angaben im Dialog" },
];

const radii = [
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
  "rounded-2xl",
  "rounded-3xl",
];

const shadows = [
  "shadow-key",
  "shadow-key-pressed",
  "shadow-key-record",
  "shadow-popover",
  "shadow-frame",
  "shadow-dialog",
];

/** Colors, type, radii and shadows from styles.css. */
export function Foundations() {
  return (
    <>
      <Section title="Farben" source="styles.css">
        <div className="flex flex-col gap-6">
          <Sample
            label={`Aus dem Onilo-Leitfaden: ${guideColors.filter(({ used }) => used).length} von ${guideColors.length} Farben übernommen`}
          >
            <ul className="flex flex-col gap-2 type-small">
              {guideColors.map(({ hex, name, used, note }) => (
                <li key={hex} className="grid grid-cols-[64px_150px_130px_1fr] items-center gap-4">
                  <span
                    className="h-10 rounded-md border border-input"
                    style={{ background: hex }}
                  />
                  <span>
                    <b className="block type-small-strong">{name}</b>
                    <code className="type-caption text-muted-foreground">{hex}</code>
                  </span>
                  <span className="flex items-center gap-1.5 type-small-strong [&_svg]:size-4">
                    {used ? <CheckIcon className="text-primary" /> : <MinusIcon />}
                    {used ? "Übernommen" : "Nicht benutzt"}
                  </span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </Sample>
          <Sample label="Nicht aus dem Leitfaden">
            <ul className="flex flex-col gap-2 type-small">
              {ownColors.map(({ names, note }) => (
                <li
                  key={names.join()}
                  className="grid grid-cols-[64px_296px_1fr] items-center gap-4"
                >
                  <span className="flex h-10 overflow-hidden rounded-md border border-input">
                    {names.map((name) => (
                      <span
                        key={name}
                        className="flex-1"
                        style={{ background: `var(--${name})` }}
                      />
                    ))}
                  </span>
                  <span className="type-small-strong">{names.join(", ")}</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </Sample>
          <p className="type-small text-muted-foreground">
            Darunter stehen alle Farben im Code. „Leitfaden“ markiert die Werte, die unverändert von
            dort stammen.
          </p>
          {Object.entries(colors).map(([group, names]) => (
            <Sample key={group} label={group}>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
                {names.map((name) => (
                  <li key={name}>
                    <Swatch name={name} />
                  </li>
                ))}
              </ul>
            </Sample>
          ))}
        </div>
      </Section>
      <Section title="Schrift" source="styles.css">
        <dl className="grid grid-cols-[max-content_1fr_max-content] items-baseline gap-x-8 gap-y-3">
          {typeStyles.map(({ style, text, use }) => (
            <div key={style} className="contents">
              <dt className="type-caption text-muted-foreground">{style.split(" ")[0]}</dt>
              <dd className={style}>{text}</dd>
              <dd className="type-caption text-muted-foreground">{use}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Ecken und Schatten" source="styles.css">
        <div className="flex flex-col gap-8">
          <Samples>
            {radii.map((radius) => (
              <Sample key={radius} label={radius}>
                <div className={`h-16 w-24 border-2 border-primary bg-accent ${radius}`} />
              </Sample>
            ))}
          </Samples>
          <Samples>
            {shadows.map((shadow) => (
              <Sample key={shadow} label={shadow}>
                <div className={`h-16 w-24 rounded-lg border bg-card ${shadow}`} />
              </Sample>
            ))}
          </Samples>
        </div>
      </Section>
    </>
  );
}

/** Reads the value from the stylesheet, so neither it nor the guide mark can go out of date. */
function Swatch({ name }: { name: string }) {
  return (
    <>
      <span
        className="mb-1 block h-12 rounded-md border border-input"
        style={{ background: `var(--${name})` }}
      />
      <span className="block type-small-strong">{name}</span>
      <code
        className="type-caption text-muted-foreground"
        ref={(element) => {
          if (!element) return;
          const value = getComputedStyle(element).getPropertyValue(`--${name}`).trim();
          const fromGuide = guideColors.some(({ hex }) => hex === value.toLowerCase());
          element.textContent = fromGuide ? `${value} · Leitfaden` : value;
        }}
      />
    </>
  );
}
