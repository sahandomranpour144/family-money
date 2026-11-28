import type { Lang } from './types';

/** The in-app guide. Button names must match the labels in i18n.ts. */
export interface Topic {
  icon: string;
  title: string;
  /** Drawn as a row of steps with arrows. */
  flow?: string[];
  points: string[];
}

export const GUIDE: Record<Lang, Topic[]> = {
  en: [
    {
      icon: '📲',
      title: 'Install on iPhone',
      flow: ['Open in Safari', 'Share', 'Add to Home Screen', 'Open the icon'],
      points: [
        'Use Safari, not the browser inside Telegram.',
        'Do the setup inside the Home Screen app: Safari keeps its data separately.',
        'On the second phone tap “Already set up on the other phone? Join it”. Setting up again creates duplicate accounts.',
      ],
    },
    {
      icon: '➕',
      title: 'Add an expense',
      flow: ['+', 'Amount', 'Category', 'Save'],
      points: [
        'The 000 key saves typing.',
        'Date is today, the account is the one used last, the person is this phone’s owner. Change them only when needed.',
        'Choose Income or Transfer at the top. A transfer between your accounts is not spending.',
      ],
    },
    {
      icon: '✏️',
      title: 'Fix mistakes',
      points: [
        'Tap any entry in Recent or History to change or delete it.',
        'If an account does not match the bank: ⚙️ Settings → tap the account → “Real balance now” → Save.',
      ],
    },
    {
      icon: '🏠',
      title: 'Read the Home screen',
      points: [
        'Net worth: accounts + assets + money owed to you − what you owe.',
        'The ring shows how much of this month’s income is spent. Red means over the limit.',
        'Dues in the next 14 days appear near the top. The app sends no notifications.',
        'Months are Persian calendar months.',
      ],
    },
    {
      icon: '🎯',
      title: 'Plan: budgets and goals',
      points: [
        'Budget: choose a category and a monthly limit. An empty limit removes it.',
        'Goal: set a target, then “Set aside”. The money stays in your accounts.',
      ],
    },
    {
      icon: '🏦',
      title: 'Loans, cheques and money lent',
      flow: ['New', 'Total left', 'Installment', 'Date'],
      points: [
        'Enter the total still to be paid, including interest. For a cheque leave the installment empty.',
        'For a loan you already had, choose “None” when asked whether money moved.',
        'Each time you pay, open the loan and tap “Record payment”.',
      ],
    },
    {
      icon: '🪙',
      title: 'Assets',
      points: [
        'Enter quantity and the price of one unit, for example grams of gold.',
        'Update the price whenever you like, with “None” as the account.',
        'Choose an account only when you buy or sell right now.',
      ],
    },
    {
      icon: '📊',
      title: 'Insights',
      points: ['Pick a month with ‹ ›. Tap a slice, a day or a bar to see its amount.'],
    },
    {
      icon: '🔄',
      title: 'Share online (once)',
      flow: ['Private repository', 'Token', 'Passphrase', 'Connect'],
      points: [
        'On GitHub create a PRIVATE repository, for example family-money-data.',
        'Settings → Developer settings → Fine-grained tokens: only that repository, permission “Contents: Read and write”. Note when it expires.',
        'In the app: ⚙️ → Sharing between phones. Enter the same three values on both phones.',
        'Type the token and passphrase only into the app. Never send them in a chat that others can read.',
        '✓ at the top of Home shows the last sync. Tap it to sync now.',
      ],
    },
    {
      icon: '📤',
      title: 'Share without internet',
      flow: ['Make backup file', 'AirDrop', 'Open a backup file'],
      points: [
        '⚙️ → Backup file. Use the same passphrase on both phones.',
        'On the other phone the file is usually in Files → Downloads.',
        'Both phones keep their entries; the newest edit of each wins.',
      ],
    },
    {
      icon: '🛟',
      title: 'Keep your data safe',
      points: [
        'Deleting the Home Screen icon erases the data on that phone.',
        'Make a backup file now and then, especially before sharing is set up.',
        'If you both forget the passphrase, backups and the shared copy cannot be opened.',
        'Updates: open the app with internet, close it fully, open it again.',
      ],
    },
  ],
  fa: [
    {
      icon: '📲',
      title: 'نصب روی آیفون',
      flow: ['باز کردن در Safari', 'Share', 'Add to Home Screen', 'باز کردن آیکون'],
      points: [
        'از Safari استفاده کنید، نه مرورگر داخل تلگرام.',
        'راه‌اندازی را داخل برنامهٔ روی صفحهٔ اصلی انجام دهید؛ Safari اطلاعات جداگانه دارد.',
        'روی گوشی دوم «روی گوشی دیگر راه‌اندازی شده؟ به آن بپیوندید» را بزنید. راه‌اندازی دوباره، حساب تکراری می‌سازد.',
      ],
    },
    {
      icon: '➕',
      title: 'ثبت خرج',
      flow: ['+', 'مبلغ', 'دسته', 'ذخیره'],
      points: [
        'کلید ۰۰۰ تایپ را کم می‌کند.',
        'تاریخ امروز، حساب آخرین حساب استفاده‌شده و شخص صاحب همین گوشی است. فقط در صورت نیاز تغییر دهید.',
        'بالای صفحه درآمد یا انتقال را انتخاب کنید. انتقال بین حساب‌های خودتان خرج حساب نمی‌شود.',
      ],
    },
    {
      icon: '✏️',
      title: 'اصلاح اشتباه',
      points: [
        'روی هر مورد در «آخرین ثبت‌ها» یا «تاریخچه» بزنید تا ویرایش یا حذف شود.',
        'اگر موجودی با بانک فرق دارد: ⚙️ تنظیمات ← روی حساب بزنید ← «موجودی واقعی الان» ← ذخیره.',
      ],
    },
    {
      icon: '🏠',
      title: 'خواندن صفحهٔ خانه',
      points: [
        'دارایی خالص: حساب‌ها + دارایی‌ها + طلب‌ها − بدهی‌ها.',
        'حلقه نشان می‌دهد چه مقدار از درآمد این ماه خرج شده. قرمز یعنی بیشتر از سقف.',
        'سررسیدهای ۱۴ روز آینده بالای صفحه دیده می‌شوند. برنامه اعلان نمی‌فرستد.',
        'ماه‌ها بر اساس تقویم شمسی هستند.',
      ],
    },
    {
      icon: '🎯',
      title: 'برنامه: بودجه و اهداف',
      points: [
        'بودجه: دسته و سقف ماهانه را انتخاب کنید. سقف خالی آن را حذف می‌کند.',
        'هدف: مبلغ هدف را تعیین کنید و بعد «کنار گذاشتن». پول در حساب‌ها می‌ماند.',
      ],
    },
    {
      icon: '🏦',
      title: 'وام، چک و طلب',
      flow: ['جدید', 'کل باقی‌مانده', 'قسط', 'تاریخ'],
      points: [
        'کل مبلغ باقی‌مانده را همراه سود وارد کنید. برای چک، قسط را خالی بگذارید.',
        'برای وامی که از قبل دارید، در سؤال جابه‌جایی پول «هیچ‌کدام» را بزنید.',
        'هر بار که پرداخت می‌کنید، وام را باز کنید و «ثبت پرداخت» را بزنید.',
      ],
    },
    {
      icon: '🪙',
      title: 'دارایی‌ها',
      points: [
        'مقدار و قیمت هر واحد را وارد کنید، مثلاً گرم طلا.',
        'هر وقت خواستید قیمت را با گزینهٔ «هیچ‌کدام» به‌روز کنید.',
        'فقط وقتی همین حالا می‌خرید یا می‌فروشید حساب را انتخاب کنید.',
      ],
    },
    {
      icon: '📊',
      title: 'گزارش',
      points: ['با ‹ › ماه را انتخاب کنید. روی هر بخش، روز یا ستون بزنید تا مبلغش دیده شود.'],
    },
    {
      icon: '🔄',
      title: 'اشتراک آنلاین (یک بار)',
      flow: ['مخزن خصوصی', 'توکن', 'عبارت رمز', 'اتصال'],
      points: [
        'در GitHub یک مخزن خصوصی (Private) بسازید، مثلاً family-money-data.',
        'در Settings ← Developer settings ← Fine-grained tokens توکنی فقط برای همان مخزن با دسترسی «Contents: Read and write» بسازید. تاریخ انقضا را یادداشت کنید.',
        'در برنامه: ⚙️ ← «اشتراک بین دو گوشی». هر سه مقدار روی دو گوشی یکسان باشد.',
        'توکن و عبارت رمز را فقط داخل برنامه بنویسید و در گفتگویی که دیگران می‌بینند نفرستید.',
        'علامت ✓ بالای خانه آخرین همگام‌سازی را نشان می‌دهد. برای همگام‌سازی روی آن بزنید.',
      ],
    },
    {
      icon: '📤',
      title: 'اشتراک بدون اینترنت',
      flow: ['ساخت فایل پشتیبان', 'AirDrop', 'بازکردن فایل پشتیبان'],
      points: [
        '⚙️ ← «فایل پشتیبان». روی هر دو گوشی یک عبارت رمز بزنید.',
        'روی گوشی دیگر، فایل معمولاً در Files ← Downloads است.',
        'اطلاعات هر دو گوشی می‌ماند و برای هر مورد آخرین ویرایش اعمال می‌شود.',
      ],
    },
    {
      icon: '🛟',
      title: 'حفظ اطلاعات',
      points: [
        'حذف آیکون از صفحهٔ اصلی، اطلاعات آن گوشی را پاک می‌کند.',
        'گاهی فایل پشتیبان بسازید، به‌خصوص پیش از راه‌اندازی اشتراک.',
        'اگر هر دو عبارت رمز را فراموش کنید، پشتیبان‌ها و نسخهٔ مشترک باز نمی‌شوند.',
        'به‌روزرسانی: برنامه را با اینترنت باز کنید، کامل ببندید و دوباره باز کنید.',
      ],
    },
  ],
};
