import type { RuleId } from '../engine';
import { cover, find, near, overlaps, scan, type Span } from './matching';
import type { Cue } from './vocabulary';

const number = "(?<![0-9])(?:[0-9]{1,3}(?:[ .,'٬،][0-9]{3}){1,4}|[0-9]{1,12})(?:[.,٫][0-9]{1,2})?(?![0-9])";
const currency = '(?:r\\$|[$€£¥₹₽₺₩﷼]|usd|eur|gbp|cad|aud|sek|kr|pln|zł|brl|rp|idr|inr|pkr|рублей|рубля|рубль|руб|rub|try|tl|aed|sar|ریالا|ریال|درهم|تومان|روپے|रुपये|रुपए|元|人民币|人民幣|円|원|đong|dong|vnd)';
const suffix = "(?: *(?:trieu|nghin|ngan|میلیون|هزار)| *[万萬만천](?: *[0-9]{1,3} *[만천백])?)?";
const amounts = new RegExp(
  `(?<![\\p{L}\\p{N}])${currency} *${number}${suffix}|${number}${suffix} *${currency}(?![a-z])`,
  'gu',
);
const minutes = /(?<![0-9])[0-9]{1,3} *(?:minut(?:e[snr]?|o[s]?|i|y|ach)?|dakika|دقائق|دقیق[هة]|دقایق|منٹ|मिनट|分钟|分鐘|分間?|분|минут[ыау]?|menit|phut)(?![a-z])/gu;
const interval = /(?:within|in(?: the next)?|en(?: moins de| menos de)?|sous|dentro de|nos proximos|em|entro|binnen|innerhalb(?: von)?|w(?: ciagu)?|за|в течение|خلال|في غضون|ظرف|में|के अंदर|के भीतर|میں|کے اندر|dalam|trong(?: vong)?|inom|在|之内|內|内|以内|안에|이내|내(?:에|로)?|icinde)/u;
const interview = /(?:interview|entrevista|entretien|vorstellungsgesprach|مقابلة|साक्षात्कार|इंटरव्यू|面试|面試|面接|면접|собеседован|mulakat|colloquio|wawancara|sollicitatiegesprek|rozmow[ay] kwalifikacyjn|phong van|مصاحبه|انٹرویو|intervju)/u;
const compensation = /(?:minimum wage|minimum salary|base salary|equal opportunity|paid in (?:crypto|bitcoin|usdt)|we pay (?:you )?in|salary (?:in|paid)|payroll)/u;
const specificFee = /(?:[ -]|avgift|gebuhr|оплат|взнос|शुल्क|फीस|費|费|金|料|수수료|등록비|فیس|وديعة|depozito)/u;
const payerRequirement = /(?:mandatory|required|must|through (?:us|our vendor)|required|obligatori|verpflichtend|vorgeschrieben|obbligatori|obrigatori|obowiazkow|обязательн|zorunlu|wajib|bat buoc|ضروري|إلزامي|अनिवार्य|必須|必须|필수|اجباری|لازمی|obligatorisk|maste|verplicht)/u;
const directReship = /^(?:reship |reenviar|reexpedier|pakete weiter|rispedire|meneruskan|kirim ulang|paketleri yeniden|переотправ|skicka om|转寄|轉寄|荷物を再発送|소포 재발송|اعد ارسال|أعد إرسال|पार्सल आगे|پارسل آگے|gui lai)/u;
const workplace = /(?:warehouse|distribution cent(?:er|re)|fulfillment cent(?:er|re)|entrepot|almacen|almoxarifado|lagerhalle|im lager|magazzino|magazyn|склад|depo|gudang|magazijn|kho hang|仓库|倉庫|물류창고|مستودع|गोदाम|انبار|گودام|lagerlokal|pa vart lager)/u;
const home = /(?:at home|from home|your home|your (?:own )?address|a domicilio|en casa|endereco pessoal|em casa|a domicile|chez vous|zu hause|privatadresse|a casa|eigen adres|thuis|w domu|на дом|на дому|evinize|evde|di rumah|tai nha|在家|家里|自宅|집에서|منزلک|فی المنزل|घर पर|در خانه|گھر پر|hemma|hemifran|din adress)/u;
const scopeBreak = /[,.!?。！？۔;，、:：—]|(?<![\p{L}])(?:but|pero|mais|aber|mas|ma|maar|ale|но|men|ama|tetapi|nhung|लेकिन|مگر|اما|لكن)(?![\p{L}])/u;
const directionalNegation = /(?:しないで|しないこと|しません|しない|하지 마|하지 않|न करें|मत करें|نہ کریں|نکنید)/u;
const employerSubject = /(?:^|\s)(?:we(?: will| would)?|our company|nous|wir|vi|wij|nos|nuestra empresa|nossa empresa|azienda|firma|мы|biz|kami|chung toi|شرکت|الشركة|ہم|कंपनी) $/u;
const ordinaryPay = /^(?:salary|wage|lon|salaire|salario|gehalt|salario|stipendio|salaris|wynagrodzenie|зарплата|maas|راتب|वेतन|薪资|薪資|給与|급여|gaji|tien luong|حقوق|تنخواہ)$/u;

type Emit = (id: RuleId, span: Span) => void;

export function couldContinue(value: string): boolean {
  return scan(value, ['forward', 'personalAccount', 'reship', 'unlock']).size > 0;
}

export function inspectContent(value: string, emit: Emit): boolean {
  const trimmed = value.trim();
  if (!trimmed || /^[a-z ]{1,5}$/u.test(trimmed)) return false;
  const hits = scan(value);
  const get = (...cues: Cue[]) => cues.flatMap((cue) => hits.get(cue) ?? []).sort((a, b) => a.start - b.start);
  const sameScope = (first: Span, second: Span) => {
    const gap = first.end <= second.start ? value.slice(first.end, second.start)
      : value.slice(second.end, Math.max(second.end, first.start));
    return !scopeBreak.test(gap);
  };
  const isNear = (first: Span, second: Span, maxDistance: number) => near([first], second, maxDistance) && sameScope(first, second);
  const negatives = get('negation');
  const negated = get('negated');
  const active = (span: Span) => !negatives.some((negative) =>
    negative.end <= span.start && value[negative.end] !== '-' && isNear(negative, span, 26))
    && !negated.some((negative) => overlaps(negative, span) || isNear(negative, span, 12))
    && !directionalNegation.test(value.slice(span.end, span.end + 12));
  if (get('warning').length) return true;

  const money = find(amounts, value);
  const fees = get('fee').filter(active);
  const entry = get('entry', 'preOffer');
  const employer = get('employerPaid', 'afterHire');
  const costsCovered = get('employerPaid');
  const required = payerRequirement.test(value);
  const candidatePays = (span: Span) => active(span)
    && !employer.some((phrase) => isNear(phrase, span, 30) && active(phrase));
  const payment = get('pay').filter((pay) => candidatePays(pay)
    && !employerSubject.test(value.slice(Math.max(0, pay.start - 32), pay.start)));
  const rates = [...get('rate'), ...find(/(?<=\d)\/(?:day|week|hour|dag|vecka|timme)\b/gu, value)];
  const easy = get('easy', 'task').filter(active);
  const withdrawals = get('unlock').filter(active);
  const earnings = get('earn');
  const offers = get('offer').filter(active);
  const promisedOutcomes = offers.filter((offer) => !ordinaryPay.test(offer.value));
  const agencies = get('agency').filter(active);

  for (const pay of payment) {
    const amount = near(money, pay, 28);
    const fee = near(fees.filter((candidate) => !overlaps(candidate, pay)), pay, 40);
    const context = near(entry, pay, 72);
    if ((amount || fee) && (context || fee)) emit('upfront', cover(pay, amount ?? fee ?? pay));
    const agency = near(agencies, pay, 72);
    if (agency && (amount || fee || near(fees, agency, 14))) emit('agency', cover(pay, amount ?? agency));
    for (const id of ['training', 'equipment'] as const) {
      const item = near(get(id).filter(active), pay, 58);
      if (item && (fee || context || required)) {
        emit(id, cover(pay, item));
      }
    }
    const task = near(withdrawals, pay, 100);
    if (task) emit('tasks', cover(pay, task));
  }
  for (const fee of fees) {
    const amount = near(money, fee, 28);
    if (!candidatePays(fee) || costsCovered.some(term => active(term) && isNear(term, fee, 55))) continue;
    if (((amount || required) && specificFee.test(fee.value)) || near(entry, fee, 40)) {
      emit('upfront', amount ? cover(amount, fee) : fee);
      for (const id of ['training', 'equipment'] as const) {
        const item = near(get(id).filter(active), fee, 10);
        if (item) emit(id, cover(item, amount ?? fee));
      }
    }
    const agency = near(agencies, fee, 40);
    if (agency && candidatePays(fee) && (amount || near(entry, fee, 40) || payerRequirement.test(value))) {
      emit('agency', cover(fee, agency));
    }
  }

  for (const rate of rates) {
    const amount = near(money, rate, 17);
    const promise = near(earnings, rate, 44) ?? near(get('guarantee').filter(active), rate, 32);
    if (amount && active(rate) && near(easy, rate, 86) && (promise || /日給|時給|일당/u.test(rate.value))) {
      emit('earnings', cover(amount, rate));
    }
  }
  for (const guarantee of get('guarantee').filter(active)) {
    const offer = near(promisedOutcomes, guarantee, 18);
    const context = value.slice(Math.max(0, guarantee.start - 10), guarantee.end + 6);
    const withholding = /(?:枠を確保|保留名额|保留名額|保证金|保證金|보증금|garantir sua vaga)/u;
    const amount = near(money, guarantee, 18);
    const payout = offer ?? (amount && near(rates, amount, 15) ? amount : undefined);
    if (payout && !compensation.test(value) && !withholding.test(context)) {
      emit('guarantee', cover(guarantee, payout));
      const agency = near(agencies, guarantee, 60);
      if (agency) emit('agency', cover(agency, guarantee));
    }
  }

  const transfers = get('transfer').filter(active);
  const recipients = get('personalAccount').filter(active);
  const receipt = get('receive').filter(active);
  const forwarding = get('forward').filter(active);
  const funds = get('funds').filter(active);
  const parcels = get('parcel').filter(active);

  for (const crypto of get('crypto').filter(active)) {
    const transfer = near(transfers, crypto, 50);
    if (transfer && !compensation.test(value) && !employer.some((phrase) => isNear(phrase, transfer, 30))) {
      emit('crypto', cover(transfer, crypto));
    }
  }
  for (const transfer of [...forwarding, ...transfers]) {
    const account = near(recipients, transfer, 120);
    const incoming = near(receipt, transfer, 120);
    const fund = near(funds, transfer, 115);
    const onward = forwarding.includes(transfer);
    if (fund && ((incoming && account) || (onward && (account || incoming)))) {
      emit('forward', cover(transfer, fund));
    }
  }
  if (!workplace.test(value) || home.test(value)) {
    for (const forward of forwarding) {
      const parcel = near(parcels, forward, 60);
      const incoming = near(receipt, forward, 100);
      if (parcel && incoming) emit('reship', cover(forward, parcel));
    }
    for (const reship of get('reship').filter(active)) {
      if (near(receipt, reship, 100) || directReship.test(reship.value)) emit('reship', reship);
    }
  }
  for (const unlock of withdrawals) {
    const task = near(get('task').filter(active), unlock, 120);
    if (task) emit('tasks', cover(task, unlock));
  }

  const requests = get('request').filter(active);
  for (const id of ['bank', 'identity'] as const) {
    for (const asset of get(id).filter(active)) {
      const request = near(requests, asset, 58);
      const secret = id === 'bank' && /(?:password|credentials|banking login|pin$|one-time|bankid-kod)/u.test(asset.value);
      if (request && (secret || candidatePays(asset)) && sameScope(request, asset)) emit(id, cover(request, asset));
    }
  }
  for (const shortcut of get('noInterview').filter(active)) emit('interview', shortcut);
  for (const shortcut of find(/\b(?:no interviews?|ingen intervju)(?=\s*(?:$|[,!]|or experience|och du))/gu, value)) {
    if (active(shortcut)) emit('interview', shortcut);
  }
  const chatOnly = get('chatOnly').filter(active);
  for (const app of get('messenger')) {
    const exclusivity = near(chatOnly, app, 40);
    if (exclusivity && (interview.test(value) || near(get('contact'), app, 75))) {
      emit('interview', cover(app, exclusivity));
    }
  }

  const reply = get('reply').filter(item => active(item)
    && !/(?:^|\s)(?:we|we will|recruiter will|vi|vi kommer att|vi ska) $/u.test(value.slice(0, item.start)));
  for (const urgent of get('urgent').filter(active)) {
    if (near(reply, urgent, 85) || near(offers, urgent, 70)) emit('urgency', urgent);
  }
  for (const duration of find(minutes, value)) {
    if (parseInt(duration.value, 10) > 60 || !active(duration) || !near(reply, duration, 85)) continue;
    const limit = near(get('shortTime'), duration, 18);
    const before = value.slice(Math.max(0, duration.start - 14), duration.start);
    const after = value.slice(duration.end, duration.end + 12);
    const prefix = before.match(/(?:^|\s)(in|en|em|w|за|binnen) $/u)?.[1];
    if (limit) {
      emit('urgency', cover(limit, duration));
    } else if (prefix) {
      emit('urgency', { start: duration.start - prefix.length - 1, end: duration.end });
    } else if (interval.test(after) || /分(?:钟|鐘|間)?(?:内|內|以内)|분 *안/u.test(duration.value + after)) {
      emit('urgency', duration);
    }
  }
  return false;
}
