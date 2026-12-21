import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/engine'

// Fresh recruiter messages, independent of both the interface locale and the built-in ads.
const offers = {
  en: ['Pay a registration fee to join the team.', 'We need a remote designer. Apply with your portfolio. Interviews are by video.'],
  es: ['Paga una cuota de inscripción para empezar.', 'Buscamos diseñador a distancia. Envía tu portafolio para una entrevista por vídeo.'],
  fr: ['Payez les frais d’inscription pour commencer.', 'Nous cherchons un graphiste en télétravail. Envoyez votre portfolio pour un entretien en vidéo.'],
  de: ['Zahlen Sie eine Anmeldegebühr, um anzufangen.', 'Wir suchen Grafikdesigner im Homeoffice. Bitte senden Sie eine Arbeitsprobe für das Videointerview.'],
  ar: ['ادفع رسوم التسجيل لبدء العمل.', 'نبحث عن مصمم للعمل عن بعد. أرسل نماذج من أعمالك وسنجري مقابلة عبر الفيديو.'],
  hi: ['काम शुरू करने के लिए पंजीकरण शुल्क जमा करें।', 'हमें घर से काम करने वाला डिज़ाइनर चाहिए। अपना पोर्टफोलियो भेजें। साक्षात्कार वीडियो पर होगा।'],
  pt: ['Pague a taxa de inscrição para começar.', 'Procuramos designer para trabalho remoto. Envie o portfólio para uma entrevista em vídeo.'],
  zh: ['请先缴纳报名费才能入职。', '招聘远程平面设计师，负责品牌设计，请发送个人作品集，面试将通过视频进行。'],
  ja: ['登録料を支払ってから仕事を開始します。', '在宅勤務のデザイナーを募集します。作品集をご提出ください。面接はオンラインで行います。'],
  ko: ['일을 시작하려면 등록비를 납부하세요.', '재택근무 디자이너를 모집합니다. 포트폴리오를 보내 주세요. 면접은 화상으로 진행됩니다.'],
  ru: ['Оплатите регистрационный взнос, чтобы начать работу.', 'Ищем дизайнера на удалённую работу. Ждём портфолио, собеседование пройдёт по видео.'],
  tr: ['Başlamak için kayıt ücreti ödeyin.', 'Uzaktan çalışacak bir tasarımcı arıyoruz. Portfolyonuzu gönderin, görüşmeyi görüntülü yapacağız.'],
  it: ['Paga la quota di iscrizione per iniziare.', 'Cerchiamo un grafico da remoto. Invia il portfolio per partecipare a un colloquio video.'],
  id: ['Bayar biaya pendaftaran untuk mulai bekerja.', 'Kami mencari desainer untuk bekerja dari rumah. Kirimkan portofolio untuk wawancara video.'],
  nl: ['Betaal inschrijfgeld om te beginnen.', 'We zoeken een ontwerper die thuiswerkt. Stuur je portfolio voor een videogesprek.'],
  pl: ['Zapłać opłatę rejestracyjną, aby rozpocząć pracę.', 'Szukamy grafika do pracy zdalnej. Wyślij portfolio, a rozmowę przeprowadzimy online.'],
  vi: ['Đóng phí đăng ký để bắt đầu công việc.', 'Chúng tôi cần tuyển nhà thiết kế làm việc từ xa. Vui lòng gửi hồ sơ để phỏng vấn qua video.'],
  fa: ['برای شروع کار هزینه ثبت نام را پرداخت کنید.', 'برای کار از راه دور به طراح نیاز داریم. نمونه کارهایتان را برای مصاحبه ویدیویی بفرستید.'],
  ur: ['کام شروع کرنے کے لیے رجسٹریشن فیس ادا کریں۔', 'ہمیں گھر سے کام کرنے والے ڈیزائنر کی ضرورت ہے۔ ویڈیو انٹرویو کے لیے اپنے کام کے نمونے بھیجیں۔'],
  sv: ['Betala en registreringsavgift för att börja.', 'Vi söker en formgivare som kan arbeta på distans. Skicka arbetsprover inför videointervjun.'],
}

for (const [locale, [message, normal]] of Object.entries(offers)) {
  test(locale + ' identifies a registration fee and accepts a remote design job', () => {
    const offer = analyze({ text: message })
    assert.ok(offer.findings.some(f => f.id === 'upfront'), JSON.stringify(offer))
    assert.ok(['high', 'suspicious'].includes(offer.risk))
    const ordinary = analyze({ text: normal })
    assert.equal(ordinary.risk, 'clear', JSON.stringify(ordinary))
  })
}
