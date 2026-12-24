const D = `Medical team|طبی ٹیم
Home|ہوم
Needs help|مدد درکار
Donors|عطیہ دہندگان
Nearby|قریب
Ranks|درجہ بندی
Rewards|انعامات
Every minute|ہر منٹ
can save a life.|ایک جان بچا سکتا ہے۔
Blood donors and ambulances across Karachi.|کراچی بھر میں خون دینے والے اور ایمبولینس۔
I need help|مجھے مدد چاہیے
I want to donate|میں خون دینا چاہتا ہوں
need blood|کو خون چاہیے
donors|عطیہ دہندگان
hospitals|ہسپتال
Request a blood group|خون کا گروپ طلب کریں
Who needs blood|کس کو خون چاہیے
Who can donate|کون خون دے سکتا ہے
Near me|میرے قریب
List an ambulance|ایمبولینس درج کریں
Top donors|بہترین عطیہ دہندگان
Ambulance helplines|ایمبولینس ہیلپ لائنز
Before you donate|خون دینے سے پہلے
Eat first, drink water and tell the medical staff about any illness or medicine. They decide whether you can donate.|پہلے کھانا کھائیں، پانی پئیں اور طبی عملے کو کسی بھی بیماری یا دوا کے بارے میں بتائیں۔ آپ خون دے سکتے ہیں یا نہیں، یہ فیصلہ وہ کریں گے۔
Ambulance|ایمبولینس
Blood|خون
Record Urdu voice note|اردو وائس نوٹ ریکارڈ کریں
Stop recording|ریکارڈنگ بند کریں
Which hospital?|کون سا ہسپتال؟
Name|نام
Phone|فون نمبر
Address|پتہ
Note|تفصیل
Add my location|میری لوکیشن شامل کریں
Location added ✓|لوکیشن شامل ہو گئی ✓
Send request|درخواست بھیجیں
I can donate|میں خون دے سکتا ہوں
Request blood|خون طلب کریں
Who can give blood|کون خون دے سکتا ہے
Pick the donor group you are looking for. The medical team makes contact, so numbers stay private.|جس گروپ کا عطیہ دہندہ چاہیے وہ چنیں۔ رابطہ طبی ٹیم کرتی ہے، اس لیے نمبر خفیہ رہتے ہیں۔
Join as donor|عطیہ دہندہ بنیں
You are on the donor list|آپ عطیہ دہندگان کی فہرست میں ہیں
The medical team will contact you when your blood matches.|خون میچ ہونے پر طبی ٹیم آپ سے رابطہ کرے گی۔
The medical team may contact me. My first name and rough area can be shown.|طبی ٹیم مجھ سے رابطہ کر سکتی ہے۔ میرا پہلا نام اور اندازاً علاقہ دکھایا جا سکتا ہے۔
Service or driver name|سروس یا ڈرائیور کا نام
Number plate|نمبر پلیٹ
List ambulance|ایمبولینس درج کریں
Team PIN|ٹیم پن
Start listening|درخواستیں سننا شروع کریں
Listening for requests|درخواستوں کا انتظار ہے
Move to next status|اگلے مرحلے پر لے جائیں
Confirm donated|عطیہ کی تصدیق کریں
Verify|تصدیق کریں
Call|کال کریں
Directions|راستہ
Hospital|ہسپتال
Sample request|نمونہ درخواست
donations|عطیات
points|پوائنٹس
pts|پوائنٹس
Your|آپ کی
ambulance|ایمبولینس
blood|خون
new|نئی
accepted|منظور
on the way|راستے میں
closed|مکمل
Life in danger? Call|جان خطرے میں ہو تو کال کریں
or Edhi|یا ایدھی
Sent. The medical team will contact you.|بھیج دیا گیا۔ طبی ٹیم آپ سے رابطہ کرے گی۔
Add a valid phone and your location|درست فون نمبر اور لوکیشن درج کریں`;
const map = Object.fromEntries(D.split('\n').map(l => l.split('|')));
export const urdu = localStorage.lang === 'ur';
export const t = s => (urdu && map[String(s).trim()]) || s;
export function startUrdu() {
  if (!urdu) return;
  document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ur';
  const set = (o, k) => { const v = t(o[k]); if (v !== o[k]) o[k] = v; };
  const walk = n => {
    if (n.nodeType === 3) return set(n, 'nodeValue');
    if (n.placeholder) set(n, 'placeholder');
    n.childNodes.forEach(walk);
  };
  walk(document.body);
  new MutationObserver(() => walk(document.body)).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
}