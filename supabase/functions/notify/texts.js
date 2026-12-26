// Λεξούλα — textes des notifications, dans la langue de l'interface de l'élève (8 langues + grec).
// Ton : convivial, sans excès (décision du 02/12/2026). Mêmes mots que l'appli (session / Übung / занятие /
// çalışma / εξάσκηση, série / Serie / racha / σερί). Une valeur peut être une liste (variantes, choisies selon le
// jour) ou un objet de pluriels (one, few, many, other) selon Intl.PluralRules.
// © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.

export const NOTIF_LANGS = ["en", "fr", "de", "es", "it", "ru", "pl", "tr", "el"];
const LOCALE = { en: "en", fr: "fr", de: "de", es: "es", it: "it", ru: "ru", pl: "pl", tr: "tr", el: "el" };

const T = {
  en: {
    daily: ["Time for your Greek ☕ Today's session is ready, 5 minutes is enough.", "Your Greek words are waiting for you. A quick session?", "A few minutes of Greek today? Your session is ready."],
    days: { one: "{n} day", other: "{n} days" },
    streak: ["{d} in a row 🔥 Keep it going today?", "Your streak: {d} 🔥 Today's session is waiting."],
    left: { one: "Just {n} more answer to finish today's session.", other: "Just {n} more answers to finish today's session." },
    miss: ["Your Greek words miss you. A short session?", "Shall we pick up where you left off? 5 minutes is enough."],
    j5: "It's been a few days… A small session to get back into it?",
    week: "A week without Greek… 5 minutes to pick up the thread?",
    j10: "Your words are still here, waiting for you. Shall we review a few?",
    bye: "We'll stop the reminders so we don't bother you. Λεξούλα is here whenever you want. Καλή συνέχεια!",
    words: { one: "{t}: {n} new word is ready.", other: "{t}: {n} new words are ready." },
    text: "New text to read: “{t}” 📖",
    held: "A text needs your review: “{t}”.",
    test: "Notifications are working ✓",
  },
  fr: {
    daily: ["C'est l'heure de ton grec ☕ Ta session du jour t'attend, 5 minutes suffisent.", "Tes mots grecs t'attendent. Une petite session ?", "Quelques minutes de grec aujourd'hui ? Ta session est prête."],
    days: { one: "{n} jour", other: "{n} jours" },
    streak: ["{d} d'affilée 🔥 On continue aujourd'hui ?", "Ta série : {d} 🔥 La session du jour t'attend."],
    left: { one: "Plus qu'une réponse pour finir ta session du jour.", other: "Plus que {n} réponses pour finir ta session du jour." },
    miss: ["Tes mots grecs s'ennuient un peu. Une petite session ?", "On reprend où tu en étais ? 5 minutes suffisent."],
    j5: "Ça fait quelques jours… Une petite session pour te remettre dans le bain ?",
    week: "Une semaine sans grec… 5 minutes pour reprendre le fil ?",
    j10: "Tes mots sont toujours là et t'attendent. On en révise quelques-uns ?",
    bye: "On arrête les rappels pour ne pas t'embêter. Λεξούλα t'attend quand tu veux. Καλή συνέχεια !",
    words: { one: "{t} : {n} nouveau mot est prêt.", other: "{t} : {n} nouveaux mots sont prêts." },
    text: "Nouveau texte à lire : « {t} » 📖",
    held: "Un texte est à examiner : « {t} ».",
    test: "Les notifications fonctionnent ✓",
  },
  de: {
    daily: ["Zeit für dein Griechisch ☕ Deine heutige Übung ist bereit, 5 Minuten reichen.", "Deine griechischen Wörter warten auf dich. Eine kurze Übung?", "Ein paar Minuten Griechisch heute? Deine Übung ist bereit."],
    days: { one: "{n} Tag", other: "{n} Tage" },
    streak: ["{d} am Stück 🔥 Machst du heute weiter?", "Deine Serie: {d} 🔥 Die heutige Übung wartet."],
    left: { one: "Nur noch {n} Antwort bis zum Ende deiner heutigen Übung.", other: "Nur noch {n} Antworten bis zum Ende deiner heutigen Übung." },
    miss: ["Deine griechischen Wörter vermissen dich. Eine kurze Übung?", "Machen wir weiter, wo du aufgehört hast? 5 Minuten reichen."],
    j5: "Schon ein paar Tage her … Eine kleine Übung zum Wiedereinstieg?",
    week: "Eine Woche ohne Griechisch … 5 Minuten, um den Faden wieder aufzunehmen?",
    j10: "Deine Wörter sind noch da und warten auf dich. Wiederholen wir ein paar?",
    bye: "Wir hören mit den Erinnerungen auf, um dich nicht zu stören. Λεξούλα ist da, wann immer du willst. Καλή συνέχεια!",
    words: { one: "{t}: {n} neues Wort ist bereit.", other: "{t}: {n} neue Wörter sind bereit." },
    text: "Neuer Text zum Lesen: „{t}“ 📖",
    held: "Ein Text wartet auf deine Durchsicht: „{t}“.",
    test: "Benachrichtigungen funktionieren ✓",
  },
  es: {
    daily: ["Hora de tu griego ☕ Tu sesión de hoy está lista, bastan 5 minutos.", "Tus palabras griegas te esperan. ¿Una sesión rápida?", "¿Unos minutos de griego hoy? Tu sesión está lista."],
    days: { one: "{n} día", other: "{n} días" },
    streak: ["{d} seguidos 🔥 ¿Seguimos hoy?", "Tu racha: {d} 🔥 La sesión de hoy te espera."],
    left: { one: "Solo te falta {n} respuesta para terminar la sesión de hoy.", other: "Solo te faltan {n} respuestas para terminar la sesión de hoy." },
    miss: ["Tus palabras griegas te echan de menos. ¿Una sesión corta?", "¿Retomamos donde lo dejaste? Bastan 5 minutos."],
    j5: "Han pasado unos días… ¿Una sesión cortita para retomar?",
    week: "Una semana sin griego… ¿5 minutos para retomar el hilo?",
    j10: "Tus palabras siguen aquí esperándote. ¿Repasamos algunas?",
    bye: "Dejamos de enviarte recordatorios para no molestarte. Λεξούλα te espera cuando quieras. Καλή συνέχεια!",
    words: { one: "{t}: {n} palabra nueva está lista.", other: "{t}: {n} palabras nuevas están listas." },
    text: "Nuevo texto para leer: «{t}» 📖",
    held: "Hay un texto por revisar: «{t}».",
    test: "Las notificaciones funcionan ✓",
  },
  it: {
    daily: ["È l'ora del tuo greco ☕ La sessione di oggi è pronta, bastano 5 minuti.", "Le tue parole greche ti aspettano. Una sessione veloce?", "Qualche minuto di greco oggi? La tua sessione è pronta."],
    days: { one: "{n} giorno", other: "{n} giorni" },
    streak: ["{d} di fila 🔥 Continuiamo oggi?", "La tua serie: {d} 🔥 La sessione di oggi ti aspetta."],
    left: { one: "Ti manca solo {n} risposta per finire la sessione di oggi.", other: "Ti mancano solo {n} risposte per finire la sessione di oggi." },
    miss: ["Le tue parole greche sentono la tua mancanza. Una sessione breve?", "Riprendiamo da dove avevi lasciato? Bastano 5 minuti."],
    j5: "Sono passati alcuni giorni… Una piccola sessione per rimetterti in pista?",
    week: "Una settimana senza greco… 5 minuti per riprendere il filo?",
    j10: "Le tue parole sono ancora qui ad aspettarti. Ne ripassiamo qualcuna?",
    bye: "Smettiamo di mandarti promemoria per non disturbarti. Λεξούλα ti aspetta quando vuoi. Καλή συνέχεια!",
    words: { one: "{t}: {n} parola nuova è pronta.", other: "{t}: {n} parole nuove sono pronte." },
    text: "Nuovo testo da leggere: «{t}» 📖",
    held: "Un testo da esaminare: «{t}».",
    test: "Le notifiche funzionano ✓",
  },
  ru: {
    daily: ["Время для греческого ☕ Сегодняшнее занятие готово, хватит 5 минут.", "Твои греческие слова ждут тебя. Небольшое занятие?", "Несколько минут греческого сегодня? Твоё занятие готово."],
    days: { one: "{n} день", few: "{n} дня", many: "{n} дней", other: "{n} дня" },
    streak: ["{d} подряд 🔥 Продолжим сегодня?", "Твоя серия: {d} 🔥 Сегодняшнее занятие ждёт."],
    left: { one: "Остался всего {n} ответ — и занятие на сегодня завершено.", few: "Осталось всего {n} ответа — и занятие на сегодня завершено.", many: "Осталось всего {n} ответов — и занятие на сегодня завершено.", other: "Осталось всего {n} ответа — и занятие на сегодня завершено." },
    miss: ["Твои греческие слова скучают по тебе. Короткое занятие?", "Вернёмся к греческому? Хватит 5 минут."],
    j5: "Прошло несколько дней… Небольшое занятие, чтобы вернуться в ритм?",
    week: "Неделя без греческого… 5 минут, чтобы снова взяться за дело?",
    j10: "Твои слова всё ещё здесь и ждут тебя. Повторим несколько?",
    bye: "Мы больше не будем присылать напоминания, чтобы не беспокоить тебя. Λεξούλα ждёт тебя, когда захочешь. Καλή συνέχεια!",
    words: { one: "{t}: готово {n} новое слово.", few: "{t}: готовы {n} новых слова.", many: "{t}: готовы {n} новых слов.", other: "{t}: готовы {n} новых слова." },
    text: "Новый текст для чтения: «{t}» 📖",
    held: "Текст ждёт проверки: «{t}».",
    test: "Уведомления работают ✓",
  },
  pl: {
    daily: ["Czas na grecki ☕ Dzisiejsza sesja jest gotowa, wystarczy 5 minut.", "Twoje greckie słówka czekają. Krótka sesja?", "Kilka minut greckiego dzisiaj? Twoja sesja jest gotowa."],
    days: { one: "{n} dzień", few: "{n} dni", many: "{n} dni", other: "{n} dnia" },
    streak: ["{d} z rzędu 🔥 Kontynuujemy dzisiaj?", "Twoja seria: {d} 🔥 Dzisiejsza sesja czeka."],
    left: { one: "Została ci tylko {n} odpowiedź do końca dzisiejszej sesji.", few: "Zostały ci tylko {n} odpowiedzi do końca dzisiejszej sesji.", many: "Zostało ci tylko {n} odpowiedzi do końca dzisiejszej sesji.", other: "Zostało ci tylko {n} odpowiedzi do końca dzisiejszej sesji." },
    miss: ["Twoje greckie słówka tęsknią. Krótka sesja?", "Wracamy do greckiego? Wystarczy 5 minut."],
    j5: "Minęło kilka dni… Mała sesja na powrót do rytmu?",
    week: "Tydzień bez greckiego… 5 minut, żeby wrócić do tematu?",
    j10: "Twoje słówka wciąż tu na ciebie czekają. Powtórzymy kilka?",
    bye: "Przestajemy wysyłać przypomnienia, żeby ci nie przeszkadzać. Λεξούλα czeka, kiedy tylko zechcesz. Καλή συνέχεια!",
    words: { one: "{t}: {n} nowe słowo jest gotowe.", few: "{t}: {n} nowe słowa są gotowe.", many: "{t}: {n} nowych słów jest gotowych.", other: "{t}: {n} nowego słowa jest gotowe." },
    text: "Nowy tekst do przeczytania: „{t}” 📖",
    held: "Tekst do przejrzenia: „{t}”.",
    test: "Powiadomienia działają ✓",
  },
  tr: {
    daily: ["Yunanca zamanı ☕ Bugünün çalışması hazır, 5 dakika yeter.", "Yunanca kelimelerin seni bekliyor. Kısa bir çalışma?", "Bugün birkaç dakika Yunanca? Çalışman hazır."],
    days: { other: "{n} gün" },
    streak: ["Üst üste {d} 🔥 Bugün devam edelim mi?", "Serin: {d} 🔥 Bugünün çalışması seni bekliyor."],
    left: { other: "Bugünün çalışmasını bitirmek için sadece {n} cevap kaldı." },
    miss: ["Yunanca kelimelerin seni özledi. Kısa bir çalışma?", "Kaldığın yerden devam edelim mi? 5 dakika yeter."],
    j5: "Birkaç gün oldu… Yeniden başlamak için küçük bir çalışma?",
    week: "Yunancasız bir hafta… İpin ucunu yeniden yakalamak için 5 dakika?",
    j10: "Kelimelerin hâlâ burada ve seni bekliyor. Birkaçını tekrar edelim mi?",
    bye: "Seni rahatsız etmemek için hatırlatmaları durduruyoruz. Λεξούλα istediğin zaman seni bekliyor. Καλή συνέχεια!",
    words: { other: "{t}: {n} yeni kelime hazır." },
    text: "Okunacak yeni metin: “{t}” 📖",
    held: "İncelemen gereken bir metin var: “{t}”.",
    test: "Bildirimler çalışıyor ✓",
  },
  el: {
    daily: ["Ώρα για ελληνικά ☕ Η σημερινή εξάσκηση είναι έτοιμη, φτάνουν 5 λεπτά.", "Οι λέξεις σου σε περιμένουν. Μια γρήγορη εξάσκηση;", "Λίγα λεπτά ελληνικά σήμερα; Η εξάσκησή σου είναι έτοιμη."],
    days: { one: "{n} μέρα", other: "{n} μέρες" },
    streak: ["Σερί {d} 🔥 Συνεχίζουμε και σήμερα;", "Το σερί σου: {d} 🔥 Η σημερινή εξάσκηση σε περιμένει."],
    left: { one: "Σου μένει μόνο {n} απάντηση για να τελειώσεις τη σημερινή εξάσκηση.", other: "Σου μένουν μόνο {n} απαντήσεις για να τελειώσεις τη σημερινή εξάσκηση." },
    miss: ["Σου έλειψαν τα ελληνικά; Μια μικρή εξάσκηση;", "Συνεχίζουμε από εκεί που σταμάτησες; Φτάνουν 5 λεπτά."],
    j5: "Πέρασαν μερικές μέρες… Μια μικρή εξάσκηση για να ξαναμπείς στο κλίμα;",
    week: "Μια εβδομάδα χωρίς ελληνικά… 5 λεπτά για να ξαναπιάσεις το νήμα;",
    j10: "Οι λέξεις σου είναι ακόμα εδώ και σε περιμένουν. Κάνουμε επανάληψη σε μερικές;",
    bye: "Σταματάμε τις υπενθυμίσεις για να μη σε ενοχλούμε. Η Λεξούλα σε περιμένει όποτε θέλεις. Καλή συνέχεια!",
    words: { one: "{t}: {n} νέα λέξη είναι έτοιμη.", other: "{t}: {n} νέες λέξεις είναι έτοιμες." },
    text: "Νέο κείμενο για διάβασμα: «{t}» 📖",
    held: "Ένα κείμενο περιμένει τον έλεγχό σου: «{t}».",
    test: "Οι ειδοποιήσεις λειτουργούν ✓",
  },
};

const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ""));
// typographie française : espace insécable avant ; : ! ? et à l'intérieur des guillemets
const frTypo = (s) => s.replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« ");

function plural(lang, forms, n) {
  const cat = new Intl.PluralRules(LOCALE[lang] || "en").select(n);
  return forms[cat] ?? forms.other;
}

// msg(lang, clé, { n, t, d }, graine) → texte final ; graine = choix stable d'une variante pour la journée
export function msg(lang, key, vars = {}, seed = 0) {
  const L = T[lang] ? lang : "en";
  let v = T[L][key];
  if (Array.isArray(v)) v = v[Math.abs(seed) % v.length];
  else if (v && typeof v === "object") v = plural(L, v, Number(vars.n) || 0);
  const all = { ...vars };
  if (vars.days != null) all.d = fill(plural(L, T[L].days, vars.days), { n: vars.days });
  const out = fill(String(v ?? ""), all);
  return L === "fr" ? frTypo(out) : out;
}
export const variants = (lang, key) => (Array.isArray(T[lang]?.[key]) ? T[lang][key].length : 1);
