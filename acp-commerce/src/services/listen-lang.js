// Listen-Ready 언어 팩: OECD 회원국(38개국)의 주 공용어 25개 + 언어 자동 판별
// 각 언어: 낭독 문구(표·코드·링크 안내), 날짜·범위·화살표·%·통화 읽기, 약어 풀어 읽기, 낭독 속도 추정
// ※ 문구는 규칙 기반 초안이며 언어별 원어민 검수가 필요합니다(주간 점검에서 개선).

const M = (s) => s.split(",");
const pctAfter = (w) => (n) => `${n} ${w}`;
const cur5 = (d, e, p, y, w) => ({ $: d, "€": e, "£": p, "¥": y, "₩": w });
const sec = (word) => (nums, t) => `${word} ${nums.join(".")}: ${t}`;
const dateDMY = (months, sep = " ") => (y, m, d) => `${d}${sep}${months[m - 1]} ${y}`;

const base = {
  end: ".", wps: 2.5, circled: (n) => `${n}. `, hash: (n) => `${n}`, pm: "± ", abbr: {}, cur: null, ui: "en",
  arrow: (a, b) => `${a} – ${b}`, range: (a) => `${a}–`,
};

function mk(code, tag, name, o) { return { ...base, code, tag, name, ...o }; }

export const LANGS = {
  ko: mk("ko", "ko-KR", "한국어", {
    link: "링크", yes: "예", no: "아니오", hold: "보류", warn: "주의", note: "참고, ", pct: (n) => `${n} 퍼센트`, pm: "플러스 마이너스 ", times: " 곱하기 ",
    and: " 및 ", then: ", 다음 ", so: ", 그래서 ", code: "코드 블록은 생략합니다.", untitled: "본문", ui: "ko", cps: 5.5,
    tableIntro: (n) => `표, ${n}개 항목입니다.`, tableCut: (s, n) => `표가 길어 ${n}개 중 ${s}개만 읽습니다.`,
    section: (nums, t) => (nums.length === 1 ? `제 ${nums[0]}장, ${t}` : `${nums[0]}장 ${nums.slice(1).join("의 ")}절, ${t}`),
    circled: (n) => `${n}번 `, hash: (n) => `${n}번`, date: (y, m, d) => `${y}년 ${m}월 ${d}일`,
    range: (a) => `${a}에서 `, arrow: null /* 조사 처리: listen.js */, cur: { $: "달러", "€": "유로", "£": "파운드", "¥": "엔", "₩": "원" }, curGlue: "",
  }),
  ja: mk("ja", "ja-JP", "日本語", {
    link: "リンク", yes: "はい", no: "いいえ", hold: "保留", warn: "注意", note: "注：", pct: (n) => `${n}パーセント`, pm: "プラスマイナス", times: "かける",
    and: "および", then: "、次に", so: "、そのため", code: "コードブロックは省略します。", untitled: "本文", ui: "ja", end: "。", cps: 7,
    tableIntro: (n) => `表、${n}行です。`, tableCut: (s, n) => `表が長いため、${n}行のうち${s}行を読み上げます。`,
    section: (nums, t) => (nums.length === 1 ? `第${nums[0]}章、${t}` : `${nums.join("の")}節、${t}`),
    circled: (n) => `${n}番、`, hash: (n) => `${n}番`, date: (y, m, d) => `${y}年${m}月${d}日`,
    range: (a) => `${a}から`, arrow: (a, b) => `${a}から${b}へ`, cur: { $: "ドル", "€": "ユーロ", "£": "ポンド", "¥": "円", "₩": "ウォン" }, curGlue: "",
  }),
  en: mk("en", "en-US", "English", {
    link: "link", yes: "yes", no: "no", hold: "on hold", warn: "warning", note: "Note: ", pct: pctAfter("percent"), pm: "plus or minus ", times: " times ",
    and: " and ", then: ", then ", so: ", so ", code: "Code block omitted.", untitled: "Main text",
    tableIntro: (n) => `Table with ${n} rows.`, tableCut: (s, n) => `The table is long; reading ${s} of ${n} rows.`, section: sec("Section"),
    hash: (n) => `number ${n}`, date: (y, m, d) => `${M("January,February,March,April,May,June,July,August,September,October,November,December")[m - 1]} ${d}, ${y}`,
    range: (a) => `${a} to `, arrow: (a, b) => `${a} to ${b}`, cur: cur5("dollars", "euros", "pounds", "yen", "won"),
    abbr: { "e.g.": "for example", "i.e.": "that is", "etc.": ["et cetera", true], "vs.": "versus", "approx.": "approximately" },
  }),
  de: mk("de", "de-DE", "Deutsch", {
    link: "Link", yes: "ja", no: "nein", hold: "pausiert", warn: "Achtung", note: "Hinweis: ", pct: pctAfter("Prozent"), pm: "plus minus ", times: " mal ",
    and: " und ", then: ", dann ", so: ", daher ", code: "Codeblock ausgelassen.", untitled: "Haupttext", wps: 2.3,
    tableIntro: (n) => `Tabelle mit ${n} Zeilen.`, tableCut: (s, n) => `Die Tabelle ist lang; ${s} von ${n} Zeilen werden gelesen.`, section: sec("Abschnitt"),
    hash: (n) => `Nummer ${n}`, date: dateDMY(M("Januar,Februar,März,April,Mai,Juni,Juli,August,September,Oktober,November,Dezember"), ". "),
    range: (a) => `${a} bis `, arrow: (a, b) => `von ${a} auf ${b}`, cur: cur5("Dollar", "Euro", "Pfund", "Yen", "Won"),
    abbr: { "z. B.": "zum Beispiel", "z.B.": "zum Beispiel", "d. h.": "das heißt", "d.h.": "das heißt", "usw.": ["und so weiter", true], "bzw.": "beziehungsweise", "ca.": "circa" },
  }),
  fr: mk("fr", "fr-FR", "Français", {
    link: "lien", yes: "oui", no: "non", hold: "en attente", warn: "attention", note: "Remarque : ", pct: pctAfter("pour cent"), pm: "plus ou moins ", times: " fois ",
    and: " et ", then: ", puis ", so: ", donc ", code: "Bloc de code omis.", untitled: "Texte principal",
    tableIntro: (n) => `Tableau de ${n} lignes.`, tableCut: (s, n) => `Le tableau est long ; lecture de ${s} lignes sur ${n}.`, section: (nums, t) => `Section ${nums.join(".")} : ${t}`,
    hash: (n) => `numéro ${n}`, date: (y, m, d) => `${d === 1 ? "1er" : d} ${M("janvier,février,mars,avril,mai,juin,juillet,août,septembre,octobre,novembre,décembre")[m - 1]} ${y}`,
    range: (a) => `${a} à `, arrow: (a, b) => `de ${a} à ${b}`, cur: cur5("dollars", "euros", "livres", "yens", "wons"),
    abbr: { "p. ex.": "par exemple", "etc.": ["et cetera", true], "env.": "environ" },
  }),
  es: mk("es", "es-ES", "Español", {
    link: "enlace", yes: "sí", no: "no", hold: "en pausa", warn: "atención", note: "Nota: ", pct: pctAfter("por ciento"), pm: "más o menos ", times: " por ",
    and: " y ", then: ", luego ", so: ", por eso ", code: "Bloque de código omitido.", untitled: "Texto principal",
    tableIntro: (n) => `Tabla de ${n} filas.`, tableCut: (s, n) => `La tabla es larga; se leen ${s} de ${n} filas.`, section: sec("Sección"),
    hash: (n) => `número ${n}`, date: (y, m, d) => `${d} de ${M("enero,febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre,diciembre")[m - 1]} de ${y}`,
    range: (a) => `${a} a `, arrow: (a, b) => `de ${a} a ${b}`, cur: cur5("dólares", "euros", "libras", "yenes", "wones"),
    abbr: { "p. ej.": "por ejemplo", "etc.": ["etcétera", true], "aprox.": "aproximadamente" },
  }),
  it: mk("it", "it-IT", "Italiano", {
    link: "link", yes: "sì", no: "no", hold: "in pausa", warn: "attenzione", note: "Nota: ", pct: pctAfter("per cento"), pm: "più o meno ", times: " per ",
    and: " e ", then: ", poi ", so: ", quindi ", code: "Blocco di codice omesso.", untitled: "Testo principale",
    tableIntro: (n) => `Tabella di ${n} righe.`, tableCut: (s, n) => `La tabella è lunga; si leggono ${s} righe su ${n}.`, section: sec("Sezione"),
    hash: (n) => `numero ${n}`, date: dateDMY(M("gennaio,febbraio,marzo,aprile,maggio,giugno,luglio,agosto,settembre,ottobre,novembre,dicembre")),
    range: (a) => `${a} a `, arrow: (a, b) => `da ${a} a ${b}`, cur: cur5("dollari", "euro", "sterline", "yen", "won"),
    abbr: { "ad es.": "ad esempio", "ecc.": ["eccetera", true] },
  }),
  pt: mk("pt", "pt-PT", "Português", {
    link: "link", yes: "sim", no: "não", hold: "em pausa", warn: "atenção", note: "Nota: ", pct: pctAfter("por cento"), pm: "mais ou menos ", times: " vezes ",
    and: " e ", then: ", depois ", so: ", por isso ", code: "Bloco de código omitido.", untitled: "Texto principal",
    tableIntro: (n) => `Tabela com ${n} linhas.`, tableCut: (s, n) => `A tabela é longa; a ler ${s} de ${n} linhas.`, section: sec("Secção"),
    hash: (n) => `número ${n}`, date: (y, m, d) => `${d} de ${M("janeiro,fevereiro,março,abril,maio,junho,julho,agosto,setembro,outubro,novembro,dezembro")[m - 1]} de ${y}`,
    range: (a) => `${a} a `, arrow: (a, b) => `de ${a} para ${b}`, cur: cur5("dólares", "euros", "libras", "ienes", "wons"),
    abbr: { "p. ex.": "por exemplo", "etc.": ["etcétera", true] },
  }),
  nl: mk("nl", "nl-NL", "Nederlands", {
    link: "link", yes: "ja", no: "nee", hold: "gepauzeerd", warn: "let op", note: "Opmerking: ", pct: pctAfter("procent"), pm: "plus of min ", times: " keer ",
    and: " en ", then: ", daarna ", so: ", dus ", code: "Codeblok overgeslagen.", untitled: "Hoofdtekst",
    tableIntro: (n) => `Tabel met ${n} rijen.`, tableCut: (s, n) => `De tabel is lang; ${s} van ${n} rijen worden voorgelezen.`, section: sec("Sectie"),
    hash: (n) => `nummer ${n}`, date: dateDMY(M("januari,februari,maart,april,mei,juni,juli,augustus,september,oktober,november,december")),
    range: (a) => `${a} tot `, arrow: (a, b) => `van ${a} naar ${b}`, cur: cur5("dollar", "euro", "pond", "yen", "won"),
    abbr: { "bijv.": "bijvoorbeeld", "enz.": ["enzovoort", true], "d.w.z.": "dat wil zeggen" },
  }),
  sv: mk("sv", "sv-SE", "Svenska", {
    link: "länk", yes: "ja", no: "nej", hold: "pausad", warn: "varning", note: "Obs: ", pct: pctAfter("procent"), times: " gånger ",
    and: " och ", then: ", sedan ", so: ", därför ", code: "Kodblock utelämnat.", untitled: "Huvudtext",
    tableIntro: (n) => `Tabell med ${n} rader.`, tableCut: (s, n) => `Tabellen är lång; ${s} av ${n} rader läses.`, section: sec("Avsnitt"),
    date: dateDMY(M("januari,februari,mars,april,maj,juni,juli,augusti,september,oktober,november,december")),
    range: (a) => `${a} till `, arrow: (a, b) => `från ${a} till ${b}`, abbr: { "t.ex.": "till exempel", "osv.": ["och så vidare", true], "bl.a.": "bland annat" },
  }),
  da: mk("da", "da-DK", "Dansk", {
    link: "link", yes: "ja", no: "nej", hold: "på pause", warn: "advarsel", note: "Bemærk: ", pct: pctAfter("procent"), times: " gange ",
    and: " og ", then: ", derefter ", so: ", derfor ", code: "Kodeblok udeladt.", untitled: "Brødtekst",
    tableIntro: (n) => `Tabel med ${n} rækker.`, tableCut: (s, n) => `Tabellen er lang; ${s} af ${n} rækker læses.`, section: sec("Afsnit"),
    date: dateDMY(M("januar,februar,marts,april,maj,juni,juli,august,september,oktober,november,december"), ". "),
    range: (a) => `${a} til `, arrow: (a, b) => `fra ${a} til ${b}`, abbr: { "f.eks.": "for eksempel", "osv.": ["og så videre", true] },
  }),
  nb: mk("nb", "nb-NO", "Norsk bokmål", {
    link: "lenke", yes: "ja", no: "nei", hold: "på pause", warn: "advarsel", note: "Merk: ", pct: pctAfter("prosent"), times: " ganger ",
    and: " og ", then: ", deretter ", so: ", derfor ", code: "Kodeblokk utelatt.", untitled: "Hovedtekst",
    tableIntro: (n) => `Tabell med ${n} rader.`, tableCut: (s, n) => `Tabellen er lang; ${s} av ${n} rader leses.`, section: sec("Avsnitt"),
    date: dateDMY(M("januar,februar,mars,april,mai,juni,juli,august,september,oktober,november,desember"), ". "),
    range: (a) => `${a} til `, arrow: (a, b) => `fra ${a} til ${b}`, abbr: { "f.eks.": "for eksempel", "osv.": ["og så videre", true] },
  }),
  fi: mk("fi", "fi-FI", "Suomi", {
    link: "linkki", yes: "kyllä", no: "ei", hold: "tauolla", warn: "huomio", note: "Huom: ", pct: pctAfter("prosenttia"), times: " kertaa ",
    and: " ja ", then: ", sitten ", so: ", siksi ", code: "Koodilohko ohitettu.", untitled: "Leipäteksti", wps: 2.1,
    tableIntro: (n) => `Taulukko, ${n} riviä.`, tableCut: (s, n) => `Taulukko on pitkä; luetaan ${s} riviä, yhteensä ${n}.`, section: sec("Osio"),
    date: dateDMY(M("tammikuuta,helmikuuta,maaliskuuta,huhtikuuta,toukokuuta,kesäkuuta,heinäkuuta,elokuuta,syyskuuta,lokakuuta,marraskuuta,joulukuuta"), ". "),
    abbr: { "esim.": "esimerkiksi", "jne.": ["ja niin edelleen", true] },
  }),
  is: mk("is", "is-IS", "Íslenska", {
    link: "tengill", yes: "já", no: "nei", hold: "í bið", warn: "athugið", note: "Athugið: ", pct: pctAfter("prósent"), times: " sinnum ",
    and: " og ", then: ", síðan ", so: ", því ", code: "Kóðabálki sleppt.", untitled: "Meginmál",
    tableIntro: (n) => `Tafla með ${n} línum.`, tableCut: (s, n) => `Taflan er löng; lesnar eru ${s} af ${n} línum.`, section: sec("Hluti"),
    date: dateDMY(M("janúar,febrúar,mars,apríl,maí,júní,júlí,ágúst,september,október,nóvember,desember"), ". "),
  }),
  pl: mk("pl", "pl-PL", "Polski", {
    link: "link", yes: "tak", no: "nie", hold: "wstrzymane", warn: "uwaga", note: "Uwaga: ", pct: pctAfter("procent"), times: " razy ",
    and: " i ", then: ", następnie ", so: ", więc ", code: "Pominięto blok kodu.", untitled: "Tekst główny", wps: 2.2,
    tableIntro: (n) => `Tabela, wierszy: ${n}.`, tableCut: (s, n) => `Tabela jest długa; odczytano ${s} z ${n} wierszy.`, section: sec("Sekcja"),
    date: dateDMY(M("stycznia,lutego,marca,kwietnia,maja,czerwca,lipca,sierpnia,września,października,listopada,grudnia")),
    abbr: { "np.": "na przykład", "itd.": ["i tak dalej", true] },
  }),
  cs: mk("cs", "cs-CZ", "Čeština", {
    link: "odkaz", yes: "ano", no: "ne", hold: "pozastaveno", warn: "pozor", note: "Poznámka: ", pct: pctAfter("procent"), times: " krát ",
    and: " a ", then: ", potom ", so: ", proto ", code: "Blok kódu vynechán.", untitled: "Hlavní text", wps: 2.2,
    tableIntro: (n) => `Tabulka, řádků: ${n}.`, tableCut: (s, n) => `Tabulka je dlouhá; čte se ${s} z ${n} řádků.`, section: sec("Oddíl"),
    date: dateDMY(M("ledna,února,března,dubna,května,června,července,srpna,září,října,listopadu,prosince"), ". "),
    abbr: { "např.": "například", "atd.": ["a tak dále", true] },
  }),
  sk: mk("sk", "sk-SK", "Slovenčina", {
    link: "odkaz", yes: "áno", no: "nie", hold: "pozastavené", warn: "pozor", note: "Poznámka: ", pct: pctAfter("percent"), times: " krát ",
    and: " a ", then: ", potom ", so: ", preto ", code: "Blok kódu vynechaný.", untitled: "Hlavný text", wps: 2.2,
    tableIntro: (n) => `Tabuľka, riadkov: ${n}.`, tableCut: (s, n) => `Tabuľka je dlhá; číta sa ${s} z ${n} riadkov.`, section: sec("Oddiel"),
    date: dateDMY(M("januára,februára,marca,apríla,mája,júna,júla,augusta,septembra,októbra,novembra,decembra"), ". "),
    abbr: { "napr.": "napríklad", "atď.": ["a tak ďalej", true] },
  }),
  sl: mk("sl", "sl-SI", "Slovenščina", {
    link: "povezava", yes: "da", no: "ne", hold: "na čakanju", warn: "pozor", note: "Opomba: ", pct: pctAfter("odstotkov"), times: " krat ",
    and: " in ", then: ", nato ", so: ", zato ", code: "Blok kode izpuščen.", untitled: "Glavno besedilo",
    tableIntro: (n) => `Tabela, vrstic: ${n}.`, tableCut: (s, n) => `Tabela je dolga; prebranih je ${s} od ${n} vrstic.`, section: sec("Razdelek"),
    date: dateDMY(M("januar,februar,marec,april,maj,junij,julij,avgust,september,oktober,november,december"), ". "),
  }),
  hu: mk("hu", "hu-HU", "Magyar", {
    link: "hivatkozás", yes: "igen", no: "nem", hold: "szüneteltetve", warn: "figyelem", note: "Megjegyzés: ", pct: pctAfter("százalék"), times: " szorozva ",
    and: " és ", then: ", majd ", so: ", ezért ", code: "Kódblokk kihagyva.", untitled: "Főszöveg", wps: 2.1,
    tableIntro: (n) => `Táblázat, ${n} sor.`, tableCut: (s, n) => `A táblázat hosszú; ${n} sorból ${s} kerül felolvasásra.`, section: (nums, t) => `${nums.join(".")}. szakasz: ${t}`,
    date: (y, m, d) => `${y}. ${M("január,február,március,április,május,június,július,augusztus,szeptember,október,november,december")[m - 1]} ${d}.`,
    abbr: { "pl.": "például", "stb.": ["és a többi", true] },
  }),
  et: mk("et", "et-EE", "Eesti", {
    link: "link", yes: "jah", no: "ei", hold: "ootel", warn: "tähelepanu", note: "Märkus: ", pct: pctAfter("protsenti"), times: " korda ",
    and: " ja ", then: ", seejärel ", so: ", seega ", code: "Koodiplokk jäeti vahele.", untitled: "Põhitekst", wps: 2.2,
    tableIntro: (n) => `Tabel, ${n} rida.`, tableCut: (s, n) => `Tabel on pikk; loetakse ${s} rida, kokku ${n}.`, section: sec("Jaotis"),
    date: dateDMY(M("jaanuar,veebruar,märts,aprill,mai,juuni,juuli,august,september,oktoober,november,detsember"), ". "),
  }),
  lv: mk("lv", "lv-LV", "Latviešu", {
    link: "saite", yes: "jā", no: "nē", hold: "apturēts", warn: "uzmanību", note: "Piezīme: ", pct: pctAfter("procenti"), times: " reizes ",
    and: " un ", then: ", tad ", so: ", tāpēc ", code: "Koda bloks izlaists.", untitled: "Pamatteksts", wps: 2.2,
    tableIntro: (n) => `Tabula, rindu skaits: ${n}.`, tableCut: (s, n) => `Tabula ir gara; tiek nolasītas ${s} no ${n} rindām.`, section: sec("Sadaļa"),
    date: (y, m, d) => `${y}. gada ${d}. ${M("janvāris,februāris,marts,aprīlis,maijs,jūnijs,jūlijs,augusts,septembris,oktobris,novembris,decembris")[m - 1]}`,
  }),
  lt: mk("lt", "lt-LT", "Lietuvių", {
    link: "nuoroda", yes: "taip", no: "ne", hold: "pristabdyta", warn: "dėmesio", note: "Pastaba: ", pct: pctAfter("procentų"), times: " kartų ",
    and: " ir ", then: ", tada ", so: ", todėl ", code: "Kodo blokas praleistas.", untitled: "Pagrindinis tekstas", wps: 2.2,
    tableIntro: (n) => `Lentelė, eilučių: ${n}.`, tableCut: (s, n) => `Lentelė ilga; skaitoma ${s} iš ${n} eilučių.`, section: sec("Skyrius"),
    date: (y, m, d) => `${y} m. ${M("sausio,vasario,kovo,balandžio,gegužės,birželio,liepos,rugpjūčio,rugsėjo,spalio,lapkričio,gruodžio")[m - 1]} ${d} d.`,
  }),
  el: mk("el", "el-GR", "Ελληνικά", {
    link: "σύνδεσμος", yes: "ναι", no: "όχι", hold: "σε αναμονή", warn: "προσοχή", note: "Σημείωση: ", pct: pctAfter("τοις εκατό"), times: " επί ",
    and: " και ", then: ", έπειτα ", so: ", άρα ", code: "Το μπλοκ κώδικα παραλείφθηκε.", untitled: "Κύριο κείμενο",
    tableIntro: (n) => `Πίνακας με ${n} γραμμές.`, tableCut: (s, n) => `Ο πίνακας είναι μεγάλος· διαβάζονται ${s} από ${n} γραμμές.`, section: sec("Ενότητα"),
    date: dateDMY(M("Ιανουαρίου,Φεβρουαρίου,Μαρτίου,Απριλίου,Μαΐου,Ιουνίου,Ιουλίου,Αυγούστου,Σεπτεμβρίου,Οκτωβρίου,Νοεμβρίου,Δεκεμβρίου")),
  }),
  tr: mk("tr", "tr-TR", "Türkçe", {
    link: "bağlantı", yes: "evet", no: "hayır", hold: "beklemede", warn: "dikkat", note: "Not: ", pct: (n) => `yüzde ${n}`, times: " çarpı ",
    and: " ve ", then: ", ardından ", so: ", bu yüzden ", code: "Kod bloğu atlandı.", untitled: "Ana metin", wps: 2.2,
    tableIntro: (n) => `Tablo, ${n} satır.`, tableCut: (s, n) => `Tablo uzun; ${n} satırdan ${s} tanesi okunuyor.`, section: sec("Bölüm"),
    date: dateDMY(M("Ocak,Şubat,Mart,Nisan,Mayıs,Haziran,Temmuz,Ağustos,Eylül,Ekim,Kasım,Aralık")),
  }),
  he: mk("he", "he-IL", "עברית", {
    link: "קישור", yes: "כן", no: "לא", hold: "בהמתנה", warn: "שימו לב", note: "הערה: ", pct: pctAfter("אחוז"), times: " כפול ",
    and: " וגם ", then: ", ואז ", so: ", לכן ", code: "קטע הקוד הושמט.", untitled: "טקסט ראשי", dir: "rtl",
    tableIntro: (n) => `טבלה עם ${n} שורות.`, tableCut: (s, n) => `הטבלה ארוכה; מוקראות ${s} מתוך ${n} שורות.`, section: sec("סעיף"),
    date: (y, m, d) => `${d} ב${M("ינואר,פברואר,מרץ,אפריל,מאי,יוני,יולי,אוגוסט,ספטמבר,אוקטובר,נובמבר,דצמבר")[m - 1]} ${y}`,
    range: (a) => `${a} עד `,
  }),
};

// 주간 개선(2026-12-20): 소수점 쉼표 언어는 0.30 → 0,30 (엔진이 날짜·천 단위로 오독 방지), 범위 대시 → 언어별 낱말
const COMMA_DECIMAL = M("de,fr,es,it,pt,nl,sv,da,nb,fi,is,pl,cs,sk,sl,hu,et,lv,lt,el,tr");
for (const c of COMMA_DECIMAL) LANGS[c].dec = ",";
const RANGE_WORD = { pl: "do", cs: "až", sk: "až", sl: "do", el: "έως", is: "til", et: "kuni", lv: "līdz" };
for (const [c, w] of Object.entries(RANGE_WORD)) LANGS[c].range = (a) => `${a} ${w} `;
// 주간 개선(2026-12-21): 리투아니아어 범위·변화 "1–7" → "1 iki 7", "0,30 – 0,27" → "nuo 0,30 iki 0,27" (원어민 검수 필요)
LANGS.lt.range = (a) => `${a} iki `;
LANGS.lt.arrow = (a, b) => `nuo ${a} iki ${b}`;

// 주간 개선(2026-12-28): 핀란드어 범위·변화는 숫자 격어미로 "1–7" → "1:stä 7:ään", "0,30 – 0,27" → "0,30:stä 0,27:ään"
// (출격 -sta/-stä, 입격 -Vn: 말로 읽을 때 마지막 수사에 맞춤. 원어민 검수 필요)
const FI_LAST = [["sta", "aan"], ["stä", "een"], ["sta", "een"], ["sta", "een"], ["stä", "ään"], ["stä", "een"], ["sta", "een"], ["stä", "ään"], ["sta", "aan"], ["stä", "ään"]];
export function fiCase(num, which) {
  const m = /^(\d{1,6})(?:,(\d+))?$/.exec(String(num));
  if (!m) return null;
  // 소수는 "a pilkku b"로 읽으므로 소수부(앞의 0 제외)가 마지막 낱말
  const spoken = m[2] !== undefined ? (m[2].replace(/^0+/, "") ? Number(m[2]) : 0) : Number(m[1]);
  let pair;
  if (spoken === 0) pair = FI_LAST[0];
  else if (spoken % 10) pair = spoken % 100 > 10 && spoken % 100 < 20 ? ["sta", "een"] /* -toista */ : FI_LAST[spoken % 10];
  else if (spoken % 100) pair = ["stä", "een"]; // kymmenen / -kymmentä
  else if (spoken % 1000) pair = ["sta", "aan"]; // sata(a)
  else if (spoken % 1e6) pair = ["sta", "een"]; // tuhat
  else return null;
  return `${num}:${which === "from" ? pair[0] : pair[1]}`;
}
LANGS.fi.range2 = (a, b) => { const x = fiCase(a, "from"), y = fiCase(b, "to"); return x && y ? `${x} ${y}` : null; };
LANGS.fi.arrow = (a, b) => {
  const [, num, tail = ""] = /^(.*?)([.]?)$/.exec(b);
  const x = fiCase(a, "from"), y = fiCase(num, "to");
  return x && y ? `${x} ${y}${tail}` : `${a} – ${b}`;
};

/** OECD 회원국(38) → 지원 언어 (※ 회원국 현황은 최신 기준 확인 필요) */
export const OECD = {
  Australia: ["en"], Austria: ["de"], Belgium: ["nl", "fr", "de"], Canada: ["en", "fr"], Chile: ["es"], Colombia: ["es"], "Costa Rica": ["es"],
  Czechia: ["cs"], Denmark: ["da"], Estonia: ["et"], Finland: ["fi", "sv"], France: ["fr"], Germany: ["de"], Greece: ["el"], Hungary: ["hu"],
  Iceland: ["is"], Ireland: ["en"], Israel: ["he"], Italy: ["it"], Japan: ["ja"], Korea: ["ko"], Latvia: ["lv"], Lithuania: ["lt"],
  Luxembourg: ["fr", "de"], Mexico: ["es"], Netherlands: ["nl"], "New Zealand": ["en"], Norway: ["nb"], Poland: ["pl"], Portugal: ["pt"],
  "Slovak Republic": ["sk"], Slovenia: ["sl"], Spain: ["es"], Sweden: ["sv"], Switzerland: ["de", "fr", "it"], Türkiye: ["tr"],
  "United Kingdom": ["en"], "United States": ["en"],
};
/** 다음 단계 후보(기기 음성 지원이 드묾): 아일랜드어 ga, 룩셈부르크어 lb, 마오리어 mi, 로망슈어 rm, 아랍어 ar */
export const NOT_YET = ["ga", "lb", "mi", "rm", "ar"];

// 라틴 문자 언어 판별용: 고빈도 기능어 + 고유 문자
const STOP = {
  en: "the and of to is in that for with this are on was it be",
  de: "der die das und ist nicht mit ein eine für auf den von zu sich auch",
  fr: "le la les et est des une pour dans que pas du sur au avec",
  es: "el la los las y es que en una por para con del se lo",
  it: "il lo gli e è di che per una non con del della sono nel",
  pt: "o os as e é de que em uma para com não do da são",
  nl: "de het een en is van dat niet met voor op zijn ook",
  sv: "och är att det en som på för med inte av till också",
  da: "og er at det en som på for med ikke af til mig hvad efter",
  nb: "og er at det en som på for med ikke av til meg hva etter",
  fi: "ja on ei että se kun mutta ovat tai joka myös oli",
  is: "og er að það ekki sem á til með við um var",
  pl: "i w nie się na to jest że do z jak dla",
  cs: "a je se v na že to s z do pro jako není",
  sk: "a je sa v na že to s z do pre ako nie",
  sl: "in je se v na da so za ki z ni pa",
  hu: "a az és hogy nem egy is van meg de csak",
  et: "ja on ei et see kui mis oli ka aga või",
  lv: "un ir ar no uz ka par nav kā bet to",
  lt: "ir yra kad su iš į ne kaip bet tai buvo",
  tr: "ve bir bu da de için ile ne çok olarak değil",
};
const STOPSET = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v.split(" "))]));
const CHARS = { de: /ß/g, es: /[ñ¿¡]/g, pt: /[ãõ]/g, fr: /[œêèç]/g, is: /[ðþ]/g, pl: /[łśźżń]/g, cs: /[řůě]/g, sk: /[ľĺŕ]/g, hu: /[őű]/g, et: /õ/g, lv: /[āēīģķļņ]/g, lt: /[ėįų]/g, tr: /[ışğ]/g, da: /[æø]/g, nb: /[æø]/g, sv: /å/g };

export function detectLang(text) {
  const count = (re) => (text.match(re) || []).length;
  const hangul = count(/[가-힣]/g), kana = count(/[\u3040-\u30ff]/g), han = count(/[\u4e00-\u9fff]/g), heb = count(/[\u0590-\u05ff]/g), greek = count(/[\u0370-\u03ff]/g);
  const latin = count(/[A-Za-z\u00c0-\u024f]/g);
  if (hangul && hangul / (hangul + latin) >= 0.3) return "ko";
  if (kana + han && (kana + han) / (kana + han + latin) >= 0.3) return "ja";
  if (heb && heb / (heb + latin) >= 0.3) return "he";
  if (greek && greek / (greek + latin) >= 0.3) return "el";
  const words = text.toLowerCase().match(/[a-z\u00c0-\u024f]+/g) || [];
  const score = {};
  for (const [lang, set] of Object.entries(STOPSET)) score[lang] = words.reduce((a, w) => a + (set.has(w) ? 1 : 0), 0);
  for (const [lang, re] of Object.entries(CHARS)) score[lang] = (score[lang] || 0) + 2 * count(re);
  let best = "en";
  for (const [lang, s] of Object.entries(score)) if (s > score[best]) best = lang;
  return best;
}

/** 플레이어 화면 문구 (한국어·일본어·영어, 그 외 언어는 영어 화면 + 해당 언어 음성) */
export const PLAYER_UI = {
  ko: { play: "재생", pause: "일시정지", prev: "이전 장", next: "다음 장", speed: "속도", voice: "음성", style: "낭독 스타일", second: "제목은 다른 목소리로", best: "추천", min: "분", sections: "개 장", safety: "운전 중에는 화면을 조작하지 마세요. 출발 전에 재생을 시작하세요.", nov: "이 기기에는 이 언어의 음성이 없습니다. 기기 설정에서 음성을 추가하세요.", styles: ["기본", "차분하게", "뉴스 브리핑", "또렷하게", "빠르게 훑기"] },
  ja: { play: "再生", pause: "一時停止", prev: "前の章", next: "次の章", speed: "速度", voice: "音声", style: "読み上げスタイル", second: "見出しは別の声で", best: "おすすめ", min: "分", sections: "章", safety: "運転中は画面を操作しないでください。出発前に再生を始めてください。", nov: "この端末にはこの言語の音声がありません。端末の設定で音声を追加してください。", styles: ["標準", "落ち着いて", "ニュース", "はっきり", "速読"] },
  en: { play: "Play", pause: "Pause", prev: "Previous", next: "Next", speed: "Speed", voice: "Voice", style: "Reading style", second: "Headings in a second voice", best: "best", min: "min", sections: " sections", safety: "Do not operate the screen while driving. Start playback before you set off.", nov: "This device has no voice for this language. Add one in the device's speech settings.", styles: ["Standard", "Calm", "News briefing", "Crisp", "Fast skim"] },
};
