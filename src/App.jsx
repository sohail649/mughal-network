import React, { useState, useRef, useEffect } from 'react';
import ReactCrop, { centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  getDocs
} from 'firebase/firestore';
import app, { db, auth } from './firebase';

const isFirebaseConfigured = Boolean(app && db);

const URDU_FONT_FAMILY =
  "'Noto Nastaliq Urdu', 'Gulzar', 'Jameel Noori Nastaleeq', Tahoma, sans-serif";

const TITLE_FONT_FAMILY =
  "'Cinzel', 'Playfair Display', Georgia, 'Times New Roman', serif";

const BLOOD_GROUP_OPTIONS = ['---', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

const THREE_DAYS_MS = 72 * 60 * 60 * 1000;

const TOP_HEADLINE_QUOTES = [
  'بکھرو نہیں، مغلو اکٹھے ہو جاؤ — ایک آواز، ایک طاقت!',
  'اتحاد میں برکت ہے، مل جل کر چلیں گے تو منزل قریب ہوگی!',
  'وہ قومیں بکھر گئیں جنہوں نے اتحاد نہیں کیا!',
  'مغلو ایک ہو جاؤ، تبھی ہر میدان میں مضبوط مقابلہ کر پاؤ گے!',
  'الگ الگ تنکے کمزور ہوتے ہیں، جڑ جائیں تو مضبوط رسی بن جاتے ہیں!',
  'ایک آواز، ایک پہچان، ایک مضبوط مغل کمیونٹی!',
  'اتحاد وہ طاقت ہے جسے کوئی توڑ نہیں سکتا!',
  'اپنوں کا ساتھ مضبوط رکھو، مشکل وقت خود آسان ہو جائے گا!',
  'تفرقہ کمزوری ہے، اتحاد ہی اصل کامیابی کی کنجی ہے!',
  'جب ہم اکٹھے کھڑے ہوں گے تو کوئی ہمیں پیچھے نہیں دھکیل سکے گا!',
  'اتحاد سے ہی عزت، وقار اور اجتماعی طاقت پیدا ہوتی ہے!',
  'بکھری ہوئی طاقت ضائع ہو جاتی ہے، جڑی ہوئی طاقت تاریخ بناتی ہے!',
  'مغلو یکجا ہو جاؤ، ایک دوسرے کا سہارا بنو!',
  'جہاں اتحاد ہوتا ہے، وہاں راستے خود بنتے چلے جاتے ہیں!',
  'ایک ہاتھ سے تالی نہیں بجتی، مل کر چلیں گے تو بات بنے گی!',
  'اتحاد کا دامن تھام لو، کوئی سازش کامیاب نہیں ہوگی!',
  'جو قوم ایک رہتی ہے، زمانہ اس کا احترام کرتا ہے!',
  'مخالفت نہیں، میل ملاپ اور اتحاد سے آگے بڑھنا ہے!',
  'مضبوط رشتے اور مضبوط اتحاد ہی ہماری اصل میراث ہے!',
  'ایک صف میں کھڑے ہو جاؤ، ہر چیلنج چھوٹا لگنے لگے گا!',
  'اتحاد کے بغیر کوئی قدم دیرپا نہیں ہوتا!',
  'آؤ سب مل کر ایک مضبوط اور بااعتماد برادری بنائیں!',
  'اتحاد سے دل جڑتے ہیں اور دلوں سے قومیں بنتی ہیں!',
  'ناراضگیاں مٹاؤ، اتحاد بڑھاؤ، آگے بڑھتے جاؤ!',
  'متحد رہو گے تو محفوظ رہو گے، بکھرو گے تو کھو جاؤ گے!',
  'ایک مقصد، ایک جذبہ، اور مضبوط اتحاد!',
  'اتحاد ہی وہ روشنی ہے جو اندھیروں کو مٹا دیتی ہے!',
  'جب ہم ایک ہوں گے تو ہماری آواز دور تک سنی جائے گی!',
  'مل کر کام کرنے میں ہی اصل برکت اور کامیابی ہے!',
  'اتحاد کی زنجیر مضبوط کرو، ہر کڑی قیمتی ہے!',
  'ٹوٹے ہوئے ٹکڑے بکھر جاتے ہیں، جڑی ہوئی چٹان کھڑی رہتی ہے!',
  'اتحاد سے حوصلہ بڑھتا ہے اور حوصلے سے فتوحات ملتی ہیں!',
  'مغلو متحد ہو جاؤ، اپنے حق اور وقار کے لیے ایک بنو!',
  'اتحاد ہماری کمزوری نہیں، ہماری سب سے بڑی طاقت ہے!',
  'جہاں اتفاق اور اتحاد ہو، وہاں ترقی کا دروازہ کھلتا ہے!',
  'ایک دوسرے کا ہاتھ تھام لو، سفر آسان ہو جائے گا!',
  'اتحاد کے سائے تلے ہر طوفان کا سامنا کیا جا سکتا ہے!',
  'بکھرنے کا انجام زوال ہے، جڑنے کا انجام عروج ہے!',
  'اتحاد کی قدر کرو، یہی ہمیں ایک مضبوط شناخت دیتا ہے!',
  'مل جل کر سوچو، مل جل کر سنوارو، ایک ہو کر دکھاؤ!',
  'جب ایک دل اور ایک سوچ ہو تو کوئی رکاوٹ نہیں رہتی!',
  'اتحاد کا پیغام گھر گھر پہنچاؤ، ایکتا کو عام کرو!',
  'مضبوط اتحاد ہی ہر میدان میں سبقت لے جانے کا راز ہے!',
  'آپس کی محبت اور اتحاد سے ہی گھر اور برادری مضبوط ہوتے ہیں!',
  'ایک ساتھ کھڑے ہونے کا نام ہی طاقت ہے!',
  'اتحاد میں وہ کشش ہے جو سب کو ایک لڑی میں پرو دیتی ہے!',
  'جو مل کر چلتے ہیں، وہ کبھی تنہا نہیں رہتے!',
  'اتحاد کو اپنا شعار بناؤ، ہر مشکل حل ہو جائے گی!',
  'ایک ہو جاؤ تاکہ کوئی بھی ہماری طاقت کو کم نہ سمجھ سکے!',
  'اتحاد زندہ باد — مغلو اکٹھے ہو جاؤ، ایک آواز، ایک طاقت!'
];

const FOOTER_TICKER_TEXT =
  'اس کمیونٹی کا مقصد اتحاد، بھائی چارہ اور بھلائی ہے؛ یہ کمیونٹی صرف سچ، حق اور انصاف کے ساتھ کھڑا ہے؛ کسی بھی غلط کام یا غلط رویے کا کبھی ساتھ نہیں دے گا۔';

const SUPER_ADMIN_EMAILS = ['sohailasgharwd@gmail.com'];

const LOCAL_MEMBERS_KEY = 'mc_bhikhi_cloud_fallback_members_v1';
const LOCAL_LEADERS_KEY = 'mc_bhikhi_cloud_fallback_leaders_v1';
const LOCAL_USERS_KEY = 'mc_bhikhi_cloud_fallback_users_v1';
const LOCAL_REMOVED_KEY = 'mc_bhikhi_cloud_fallback_removed_v1';
const LOCAL_FUNDS_KEY = 'mc_bhikhi_cloud_fallback_funds_v1';
const LOCAL_CONSUMED_FUNDS_KEY = 'mc_bhikhi_cloud_fallback_consumed_funds_v1';
const LOCAL_NOTIFICATIONS_KEY = 'mc_bhikhi_cloud_fallback_notifications_v1';
const LOCAL_COUNTERS_KEY = 'mc_bhikhi_cloud_fallback_counters_v1';

function readCachedNotificationsImmediately() {
  try {
    const raw = localStorage.getItem(LOCAL_NOTIFICATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter((n) => Number(n?.expiresAtMs || 0) > now);
  } catch {
    return [];
  }
}

function formatMemberCode(num) {
  return `000${Number(num)}`;
}

function extractMemberNum(m) {
  const directNum = Number(m?.memberNumber);
  if (Number.isInteger(directNum) && directNum > 0) return directNum;
  const match = String(m?.code || '').match(/(\d+)/);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  return null;
}

function extractLeaderNum(l) {
  const directNum = Number(l?.leaderNumber);
  if (Number.isInteger(directNum) && directNum > 0) return directNum;
  const match = String(l?.leaderCode || '').match(/(\d+)/);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  return null;
}

function getNextAvailableNumber(items, storedLastNum = 0, extractor = extractMemberNum) {
  const usedNums = new Set();
  let highestNum = Number(storedLastNum || 0);

  for (const item of items || []) {
    const num = extractor(item);
    if (num) {
      usedNums.add(num);
      if (num > highestNum) highestNum = num;
    }
  }

  for (let candidate = 1; candidate <= highestNum; candidate += 1) {
    if (!usedNums.has(candidate)) {
      return {
        nextNum: candidate,
        nextCounterMax: Math.max(highestNum, Number(storedLastNum || 0))
      };
    }
  }

  const nextVal = highestNum + 1;
  return {
    nextNum: nextVal,
    nextCounterMax: nextVal
  };
}

function getNextAvailableMemberNumber(currentMembers, storedLastNum = 0) {
  return getNextAvailableNumber(currentMembers, storedLastNum, extractMemberNum);
}

function getNextAvailableLeaderNumber(currentLeaders, storedLastNum = 0) {
  return getNextAvailableNumber(currentLeaders, storedLastNum, extractLeaderNum);
}

function formatWhatsAppLink(rawPhone) {
  if (!rawPhone) return null;

  const normalized = String(rawPhone).replace(/[۰-۹٠-٩]/g, (d) =>
    String('0123456789'[d.charCodeAt(0) & 15])
  );

  let digits = normalized.replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('0092')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = '92' + digits.slice(1);
  }

  return digits.length >= 10 ? `https://wa.me/${digits}` : null;
}

function WhatsAppIcon({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      style={{ display: 'inline-block', flexShrink: 0 }}
    >
      <path d="M20.52 3.48A11.82 11.82 0 0 0 12.07 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.96L0 24l6.31-1.66a11.86 11.86 0 0 0 5.76 1.47h.01c6.57 0 11.91-5.34 11.91-11.91 0-3.18-1.24-6.17-3.47-8.42zm-8.45 18.32h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.75.98 1-3.65-.24-.38a9.84 9.84 0 0 1-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.89-9.9 9.89zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.5s1.07 2.9 1.22 3.1c.15.2 2.11 3.22 5.11 4.52.71.31 1.27.49 1.7.63.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('member_view');
  const [isNavMenuOpen, setIsNavMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [isHeadlinePaused, setIsHeadlinePaused] = useState(false);

  const [notificationsList, setNotificationsList] = useState(() =>
    readCachedNotificationsImmediately()
  );
  const [notificationIndex, setNotificationIndex] = useState(0);
  const [isNotifPaused, setIsNotifPaused] = useState(false);
  const [nowTimestamp, setNowTimestamp] = useState(() => Date.now());
  const [showAddNotificationForm, setShowAddNotificationForm] = useState(false);
  const [notifTextInput, setNotifTextInput] = useState('');
  const [notifEndDateTimeInput, setNotifEndDateTimeInput] = useState('');

  const [members, setMembers] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [removedHistory, setRemovedHistory] = useState([]);
  const [fundsList, setFundsList] = useState([]);
  const [consumedFundsList, setConsumedFundsList] = useState([]);
  const [counters, setCounters] = useState({
    lastMemberNum: 0,
    lastLeaderNum: 0
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [familyFilter, setFamilyFilter] = useState('ALL');
  const [selectedBloodGroupFilter, setSelectedBloodGroupFilter] = useState('ALL');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const exitConfirmTimerRef = useRef(null);
  const exitConfirmArmedRef = useRef(false);
  const activeSectionRef = useRef('member_view');

  const [inlineEditState, setInlineEditState] = useState(null);
  const [editImgSrc, setEditImgSrc] = useState('');
  const [editCrop, setEditCrop] = useState();
  const [editCompletedCrop, setEditCompletedCrop] = useState(null);
  const editImgRef = useRef(null);
  const editFileInputRef = useRef(null);

  const [inlineDeleteId, setInlineDeleteId] = useState(null);

  const [inlineFundTarget, setInlineFundTarget] = useState(null);
  const [fundAmountInput, setFundAmountInput] = useState('');
  const [fundRemarkInput, setFundRemarkInput] = useState('');

  const [showConsumeForm, setShowConsumeForm] = useState(false);
  const [consumeAmountInput, setConsumeAmountInput] = useState('');
  const [consumeDetailInput, setConsumeDetailInput] = useState('');

  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: '',
    fatherName: '',
    profession: '',
    education: '',
    age: '',
    phone: '',
    bloodGroup: '---',
    familyNumber: ''
  });

  const [previewCard, setPreviewCard] = useState({
    name: '',
    fatherName: '',
    profession: '',
    education: '',
    age: '',
    phone: '',
    bloodGroup: '---',
    familyNumber: '',
    addedBy: '',
    code: formatMemberCode(1),
    cardTheme: 'blue'
  });

  const [imgSrc, setImgSrc] = useState('');
  const [crop, setCrop] = useState();
  const [completedCrop, setCompletedCrop] = useState(null);
  const [croppedImage, setCroppedImage] = useState(null);
  const imgRef = useRef(null);
  const fileInputRef = useRef(null);

  function notify(msg) {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 5000);
  }

  function selectSection(sectionKey) {
    setActiveSection(sectionKey);
    setIsNavMenuOpen(false);
    setIsProfileMenuOpen(false);
    exitConfirmArmedRef.current = false;
  }

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    try {
      if (window.history && window.history.state?.mcGuard !== true) {
        window.history.pushState({ mcGuard: true }, '');
      }
    } catch {
      // ignore
    }

    const handlePopState = () => {
      try {
        window.history.pushState({ mcGuard: true }, '');
      } catch {
        // ignore
      }

      if (isNavMenuOpen) {
        setIsNavMenuOpen(false);
        return;
      }

      if (isProfileMenuOpen) {
        setIsProfileMenuOpen(false);
        return;
      }

      if (activeSectionRef.current !== 'member_view') {
        setActiveSection('member_view');
        exitConfirmArmedRef.current = false;
        if (exitConfirmTimerRef.current) {
          clearTimeout(exitConfirmTimerRef.current);
          exitConfirmTimerRef.current = null;
        }
        notify('آپ ہوم اسکرین پر آ گئے ہیں۔');
        return;
      }

      if (!exitConfirmArmedRef.current) {
        exitConfirmArmedRef.current = true;
        notify('ایپ بند کرنے کے لیے 3 سیکنڈ کے اندر دوبارہ بیک بٹن دبائیں۔');
        if (exitConfirmTimerRef.current) {
          clearTimeout(exitConfirmTimerRef.current);
        }
        exitConfirmTimerRef.current = setTimeout(() => {
          exitConfirmArmedRef.current = false;
          exitConfirmTimerRef.current = null;
        }, 3000);
      } else {
        exitConfirmArmedRef.current = false;
        if (exitConfirmTimerRef.current) {
          clearTimeout(exitConfirmTimerRef.current);
          exitConfirmTimerRef.current = null;
        }
        try {
          window.close();
        } catch {
          // ignore
        }
        notify('ایپ / ونڈو بند کرنے کی کمانڈ بھیج دی گئی ہے۔');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isNavMenuOpen, isProfileMenuOpen]);

  const userEmail = String(user?.email || '').trim().toLowerCase();
  const isGoogleSuperAdmin = userEmail !== '' && SUPER_ADMIN_EMAILS.includes(userEmail);
  const matchedLeader =
    userEmail !== ''
      ? leaders.find((l) => String(l.email || '').trim().toLowerCase() === userEmail)
      : null;

  const isSuperAdmin = isGoogleSuperAdmin;
  const isLeader = Boolean(matchedLeader);
  const canCreateLeaders =
    isSuperAdmin || Boolean(isLeader && matchedLeader?.canCreateLeaders);
  const hasAnyRoleAccess = isSuperAdmin || isLeader;
  const roleMode = isSuperAdmin ? 'super_admin' : isLeader ? 'leader' : 'public_visitor';

  const currentAdderName =
    roleMode === 'leader' && matchedLeader
      ? String(matchedLeader.name || matchedLeader.leaderCode || 'لیڈر')
      : 'سپر ایڈمن';

  function resetInlineEditPhotoState() {
    setEditImgSrc('');
    setEditCrop(undefined);
    setEditCompletedCrop(null);
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  }

  function clearInlineEdit() {
    setInlineEditState(null);
    resetInlineEditPhotoState();
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTimestamp(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!hasAnyRoleAccess) {
      if (
        activeSection !== 'funds_view' &&
        activeSection !== 'blood_group_view' &&
        activeSection !== 'leaders_public_view'
      ) {
        setActiveSection('member_view');
      }
      setShowAddMemberForm(false);
      setShowAddNotificationForm(false);
      setInlineEditState(null);
      setEditImgSrc('');
      setEditCrop(undefined);
      setEditCompletedCrop(null);
      setInlineDeleteId(null);
      setInlineFundTarget(null);
      setShowConsumeForm(false);
    } else if (activeSection === 'admin_panel' && !isSuperAdmin) {
      setActiveSection('leader_view');
    } else if (activeSection === 'leader_view' && !isLeader && !isSuperAdmin) {
      setActiveSection('member_view');
    }
  }, [hasAnyRoleAccess, isSuperAdmin, isLeader, activeSection]);

  useEffect(() => {
    if (!user || !user.email) return;
    const cleanEmail = String(user.email).trim().toLowerCase();
    const docId = encodeURIComponent(cleanEmail);
    const userPayload = {
      email: cleanEmail,
      displayName: String(user.displayName || cleanEmail.split('@')[0]),
      photoURL: user.photoURL || null,
      lastLoginAt: String(new Date().toLocaleString('ur-PK')),
      lastLoginMs: Number(Date.now())
    };

    if (isFirebaseConfigured) {
      setDoc(doc(db, 'users', docId), userPayload, { merge: true }).catch(() => {});
    } else {
      setRegisteredUsers((prev) => {
        const filtered = prev.filter((u) => u.email !== cleanEmail);
        return [{ id: docId, ...userPayload }, ...filtered];
      });
    }
  }, [user]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      try {
        setMembers(JSON.parse(localStorage.getItem(LOCAL_MEMBERS_KEY) || '[]'));
        setLeaders(JSON.parse(localStorage.getItem(LOCAL_LEADERS_KEY) || '[]'));
        setRegisteredUsers(JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]'));
        setRemovedHistory(JSON.parse(localStorage.getItem(LOCAL_REMOVED_KEY) || '[]'));
        setFundsList(JSON.parse(localStorage.getItem(LOCAL_FUNDS_KEY) || '[]'));
        setConsumedFundsList(
          JSON.parse(localStorage.getItem(LOCAL_CONSUMED_FUNDS_KEY) || '[]')
        );
        setNotificationsList(
          JSON.parse(localStorage.getItem(LOCAL_NOTIFICATIONS_KEY) || '[]')
        );
        setCounters(
          JSON.parse(
            localStorage.getItem(LOCAL_COUNTERS_KEY) ||
              '{"lastMemberNum":0,"lastLeaderNum":0}'
          )
        );
      } catch {
        // ignore
      }
      setAuthLoading(false);
      return;
    }

    const unsubAuth = auth
      ? onAuthStateChanged(auth, (currentUser) => {
          setUser(currentUser);
          setAuthLoading(false);
        })
      : () => setAuthLoading(false);

    const unsubMembers = onSnapshot(
      collection(db, 'members'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort(
          (a, b) => Number(extractMemberNum(a) || 0) - Number(extractMemberNum(b) || 0)
        );
        setMembers(list);
      },
      (err) => notify(`ممبران لوڈ کرنے میں مسئلہ: ${err.message}`)
    );

    const unsubLeaders = onSnapshot(
      collection(db, 'leaders'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Number(a.leaderNumber || 0) - Number(b.leaderNumber || 0));
        setLeaders(list);
      },
      (err) => notify(`لیڈرز لوڈ کرنے میں مسئلہ: ${err.message}`)
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Number(b.lastLoginMs || 0) - Number(a.lastLoginMs || 0));
        setRegisteredUsers(list);
      },
      () => {}
    );

    const unsubRemoved = onSnapshot(
      collection(db, 'removedHistory'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Number(b.removedAtMs || 0) - Number(a.removedAtMs || 0));
        setRemovedHistory(list);
      },
      (err) => notify(`ہسٹری لوڈ کرنے میں مسئلہ: ${err.message}`)
    );

    const unsubFunds = onSnapshot(
      collection(db, 'funds'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
        setFundsList(list);
      },
      (err) => notify(`فنڈز لوڈ کرنے میں مسئلہ: ${err.message}`)
    );

    const unsubConsumedFunds = onSnapshot(
      collection(db, 'consumedFunds'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
        setConsumedFundsList(list);
      },
      (err) => notify(`کنزیوم فنڈز لوڈ کرنے میں مسئلہ: ${err.message}`)
    );

    const unsubNotifications = onSnapshot(
      collection(db, 'notifications'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
        setNotificationsList(list);
      },
      () => {}
    );

    const unsubMeta = onSnapshot(
      doc(db, 'meta', 'counters'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() || {};
          setCounters({
            lastMemberNum: Number(data.lastMemberNum || 0),
            lastLeaderNum: Number(data.lastLeaderNum || 0)
          });
        }
      },
      (err) => notify(`کاؤنٹرز لوڈ کرنے میں مسئلہ: ${err.message}`)
    );

    return () => {
      unsubAuth();
      unsubMembers();
      unsubLeaders();
      unsubUsers();
      unsubRemoved();
      unsubFunds();
      unsubConsumedFunds();
      unsubNotifications();
      unsubMeta();
    };
  }, []);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    localStorage.setItem(LOCAL_MEMBERS_KEY, JSON.stringify(members));
  }, [members]);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    localStorage.setItem(LOCAL_LEADERS_KEY, JSON.stringify(leaders));
  }, [leaders]);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(registeredUsers));
  }, [registeredUsers]);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    localStorage.setItem(LOCAL_REMOVED_KEY, JSON.stringify(removedHistory));
  }, [removedHistory]);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    localStorage.setItem(LOCAL_FUNDS_KEY, JSON.stringify(fundsList));
  }, [fundsList]);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    localStorage.setItem(
      LOCAL_CONSUMED_FUNDS_KEY,
      JSON.stringify(consumedFundsList)
    );
  }, [consumedFundsList]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LOCAL_NOTIFICATIONS_KEY,
        JSON.stringify(notificationsList)
      );
    } catch {
      // ignore
    }
  }, [notificationsList]);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    localStorage.setItem(LOCAL_COUNTERS_KEY, JSON.stringify(counters));
  }, [counters]);

  const activeNotifications = notificationsList.filter((n) => {
    const expiryMs = Number(n.expiresAtMs || 0);
    return expiryMs > nowTimestamp;
  });

  useEffect(() => {
    if (notificationIndex >= activeNotifications.length) {
      setNotificationIndex(0);
    }
  }, [activeNotifications.length, notificationIndex]);

  useEffect(() => {
    if (!hasAnyRoleAccess) return;
    const expiredItems = notificationsList.filter((n) => {
      const expiryMs = Number(n.expiresAtMs || 0);
      return expiryMs > 0 && expiryMs <= nowTimestamp;
    });
    if (expiredItems.length === 0) return;

    expiredItems.forEach((item) => {
      if (!item?.id) return;
      if (isFirebaseConfigured) {
        deleteDoc(doc(db, 'notifications', item.id)).catch(() => {});
      } else {
        setNotificationsList((prev) => prev.filter((n) => n.id !== item.id));
      }
    });
  }, [notificationsList, nowTimestamp, hasAnyRoleAccess]);

  async function handleSaveNotification(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!hasAnyRoleAccess) return;

    const cleanText = String(notifTextInput || '').trim();
    if (!cleanText) {
      notify('براہِ کرم نوٹیفیکیشن کا پیغام لکھیں۔');
      return;
    }

    const createdMs = Number(Date.now());
    let expiresMs = createdMs + THREE_DAYS_MS;

    if (notifEndDateTimeInput) {
      const parsedEnd = Date.parse(notifEndDateTimeInput);
      if (Number.isNaN(parsedEnd) || parsedEnd <= createdMs) {
        notify('اینڈنگ ٹائم موجودہ وقت سے آگے کا منتخب کریں۔');
        return;
      }
      expiresMs = parsedEnd;
    }

    setIsSaving(true);
    try {
      const notifId = `notif_${createdMs}_${Math.random().toString(36).slice(2, 6)}`;
      const notifRecord = {
        text: cleanText,
        createdBy: currentAdderName,
        createdByEmail: userEmail,
        createdAt: String(new Date(createdMs).toLocaleString('ur-PK')),
        createdAtMs: createdMs,
        expiresAt: String(new Date(expiresMs).toLocaleString('ur-PK')),
        expiresAtMs: expiresMs,
        isCustomExpiry: Boolean(notifEndDateTimeInput)
      };

      if (isFirebaseConfigured) {
        await setDoc(doc(db, 'notifications', notifId), notifRecord);
      } else {
        setNotificationsList((prev) => [{ id: notifId, ...notifRecord }, ...prev]);
      }

      setNotifTextInput('');
      setNotifEndDateTimeInput('');
      setShowAddNotificationForm(false);
      setNotificationIndex(0);
      notify('نوٹیفیکیشن کامیابی سے شامل کر دیا گیا ہے۔');
    } catch (err) {
      notify(`نوٹیفیکیشن محفوظ کرنے میں مسئلہ: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteNotification(notifItem) {
    if (!hasAnyRoleAccess || !notifItem?.id) return;
    const isOwner =
      userEmail !== '' &&
      String(notifItem.createdByEmail || '').trim().toLowerCase() === userEmail;
    if (!isSuperAdmin && !isOwner) {
      notify('صرف سپر ایڈمن یا متعلقہ لیڈر ہی یہ نوٹیفیکیشن ختم کر سکتا ہے۔');
      return;
    }

    try {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'notifications', notifItem.id));
      } else {
        setNotificationsList((prev) => prev.filter((n) => n.id !== notifItem.id));
      }
      notify('نوٹیفیکیشن ختم کر دیا گیا ہے۔');
    } catch (err) {
      notify(`نوٹیفیکیشن ختم کرنے میں مسئلہ: ${err.message}`);
    }
  }

  async function handleGoogleLogin() {
    if (!auth) {
      notify('Firebase Auth دستیاب نہیں ہے۔');
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      notify(`خوش آمدید ${result.user?.displayName || result.user?.email}!`);
    } catch (err) {
      notify(`گوگل لاگ ان میں مسئلہ: ${err.message}`);
    }
  }

  async function handleLogout() {
    setActiveSection('member_view');
    setIsNavMenuOpen(false);
    setIsProfileMenuOpen(false);
    setShowAddMemberForm(false);
    setShowAddNotificationForm(false);
    clearInlineEdit();
    setInlineDeleteId(null);
    setInlineFundTarget(null);
    setShowConsumeForm(false);
    if (auth && user) {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
    notify('آپ لاگ آؤٹ ہو چکے ہیں۔');
  }

  function cropImageToCompressedDataUrl(imageElement, activeCrop) {
    const canvas = document.createElement('canvas');
    const scaleX = imageElement.naturalWidth / imageElement.width;
    const scaleY = imageElement.naturalHeight / imageElement.height;

    const pixelCrop =
      activeCrop.unit === '%'
        ? {
            x: (activeCrop.x / 100) * imageElement.width,
            y: (activeCrop.y / 100) * imageElement.height,
            width: (activeCrop.width / 100) * imageElement.width,
            height: (activeCrop.height / 100) * imageElement.height
          }
        : activeCrop;

    const rawW = Math.max(1, Math.round(pixelCrop.width * scaleX));
    const rawH = Math.max(1, Math.round(pixelCrop.height * scaleY));
    const maxDim = 280;
    const ratio = Math.min(1, maxDim / Math.max(rawW, rawH));

    canvas.width = Math.max(1, Math.round(rawW * ratio));
    canvas.height = Math.max(1, Math.round(rawH * ratio));
    const ctx = canvas.getContext('2d');

    ctx.drawImage(
      imageElement,
      pixelCrop.x * scaleX,
      pixelCrop.y * scaleY,
      pixelCrop.width * scaleX,
      pixelCrop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return canvas.toDataURL('image/jpeg', 0.8);
  }

  function onSelectFile(e) {
    if (e.target.files && e.target.files.length > 0) {
      setCrop(undefined);
      setCompletedCrop(null);
      const reader = new FileReader();
      reader.addEventListener('load', () => setImgSrc(String(reader.result || '')));
      reader.readAsDataURL(e.target.files[0]);
    }
  }

  function onImageLoad(e) {
    const { width, height } = e.currentTarget;
    const initialCrop = centerCrop(
      makeAspectCrop({ unit: '%', width: 85 }, 1, width, height),
      width,
      height
    );
    setCrop(initialCrop);
    setCompletedCrop(initialCrop);
  }

  function handleCrop() {
    if (!imgRef.current) return;
    const activeCrop = completedCrop || crop;
    if (!activeCrop) return;

    setCroppedImage(cropImageToCompressedDataUrl(imgRef.current, activeCrop));
    setImgSrc('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    notify('تصویر کراپ ہو کر سیٹ ہو گئی ہے۔');
  }

  function handleCancelCrop() {
    setImgSrc('');
    setCompletedCrop(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function onSelectEditFile(e) {
    if (e.target.files && e.target.files.length > 0) {
      setEditCrop(undefined);
      setEditCompletedCrop(null);
      const reader = new FileReader();
      reader.addEventListener('load', () =>
        setEditImgSrc(String(reader.result || ''))
      );
      reader.readAsDataURL(e.target.files[0]);
    }
  }

  function onEditImageLoad(e) {
    const { width, height } = e.currentTarget;
    const initialCrop = centerCrop(
      makeAspectCrop({ unit: '%', width: 85 }, 1, width, height),
      width,
      height
    );
    setEditCrop(initialCrop);
    setEditCompletedCrop(initialCrop);
  }

  function handleApplyEditCrop() {
    if (!editImgRef.current || !inlineEditState) return;
    const activeCrop = editCompletedCrop || editCrop;
    if (!activeCrop) return;

    const newPhotoUrl = cropImageToCompressedDataUrl(editImgRef.current, activeCrop);
    setInlineEditState((prev) => (prev ? { ...prev, photo: newPhotoUrl } : prev));
    resetInlineEditPhotoState();
    notify('نئی تصویر کراپ ہو کر کارڈ میں سیٹ ہو گئی ہے۔');
  }

  function openInlineFundBox({ idKey, name, codeText, roleType, photo }) {
    if (!hasAnyRoleAccess) return;
    clearInlineEdit();
    setInlineDeleteId(null);
    setInlineFundTarget({
      id: idKey,
      name: name || 'نامعلوم',
      code: codeText || '',
      roleType: roleType || 'member',
      photo: photo || null
    });
    setFundAmountInput('');
    setFundRemarkInput('');
  }

  function parseNumericAmount(rawVal) {
    const normalizedNum = String(rawVal || '').replace(/[۰-۹٠-٩]/g, (d) =>
      String('0123456789'[d.charCodeAt(0) & 15])
    );
    return Number(normalizedNum.replace(/[^\d.]/g, ''));
  }

  async function handleSaveFundEntry(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!hasAnyRoleAccess || !inlineFundTarget) return;

    const amountNum = parseNumericAmount(fundAmountInput);
    if (!amountNum || amountNum <= 0) {
      notify('براہِ کرم درست رقم (روپیز) درج کریں۔');
      return;
    }

    setIsSaving(true);
    try {
      const nowMs = Number(Date.now());
      const nowFormatted = String(new Date().toLocaleString('ur-PK'));
      const fundId = `fund_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;

      const fundRecord = {
        personId: String(inlineFundTarget.id),
        personName: String(inlineFundTarget.name),
        personCode: String(inlineFundTarget.code),
        personRole: String(inlineFundTarget.roleType),
        personPhoto: inlineFundTarget.photo || null,
        amount: amountNum,
        remark: String(fundRemarkInput || '').trim(),
        recordedBy: currentAdderName,
        createdAt: nowFormatted,
        createdAtMs: nowMs
      };

      if (isFirebaseConfigured) {
        await setDoc(doc(db, 'funds', fundId), fundRecord);
      } else {
        setFundsList((prev) => [{ id: fundId, ...fundRecord }, ...prev]);
      }

      setInlineFundTarget(null);
      setFundAmountInput('');
      setFundRemarkInput('');
      notify(`${fundRecord.personName} کا Rs. ${amountNum.toLocaleString()} فنڈ ایڈ ہو گیا۔`);
    } catch (err) {
      notify(`فنڈ محفوظ کرنے میں مسئلہ: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveConsumedFund(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!hasAnyRoleAccess) return;

    const amountNum = parseNumericAmount(consumeAmountInput);
    const cleanDetail = String(consumeDetailInput || '').trim();

    if (!amountNum || amountNum <= 0) {
      notify('براہِ کرم استعمال شدہ رقم (Rs.) درج کریں۔');
      return;
    }
    if (!cleanDetail) {
      notify('براہِ کرم تفصیل لکھیں کہ فنڈ کس کام پر استعمال کیا گیا۔');
      return;
    }

    setIsSaving(true);
    try {
      const nowMs = Number(Date.now());
      const nowFormatted = String(new Date().toLocaleString('ur-PK'));
      const consumeId = `consume_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;

      const consumeRecord = {
        amount: amountNum,
        detail: cleanDetail,
        consumedBy: currentAdderName,
        createdAt: nowFormatted,
        createdAtMs: nowMs
      };

      if (isFirebaseConfigured) {
        await setDoc(doc(db, 'consumedFunds', consumeId), consumeRecord);
      } else {
        setConsumedFundsList((prev) => [{ id: consumeId, ...consumeRecord }, ...prev]);
      }

      setConsumeAmountInput('');
      setConsumeDetailInput('');
      setShowConsumeForm(false);
      notify(`Rs. ${amountNum.toLocaleString()} استعمال شدہ فنڈ درج ہو گیا۔`);
    } catch (err) {
      notify(`کنزیوم فنڈ محفوظ کرنے میں مسئلہ: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteFundEntry(fundId) {
    if (!isSuperAdmin || !fundId) return;
    try {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'funds', fundId));
      } else {
        setFundsList((prev) => prev.filter((f) => f.id !== fundId));
      }
      notify('فنڈ ریکارڈ حذف کر دیا گیا ہے۔');
    } catch (err) {
      notify(`فنڈ حذف کرنے میں مسئلہ: ${err.message}`);
    }
  }

  async function handleDeleteConsumedFundEntry(consumeId) {
    if (!isSuperAdmin || !consumeId) return;
    try {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'consumedFunds', consumeId));
      } else {
        setConsumedFundsList((prev) => prev.filter((c) => c.id !== consumeId));
      }
      notify('کنزیوم فنڈ ریکارڈ حذف کر دیا گیا ہے۔');
    } catch (err) {
      notify(`کنزیوم فنڈ حذف کرنے میں مسئلہ: ${err.message}`);
    }
  }

  async function handleMakeLeaderFromGmail(targetUser) {
    if (!canCreateLeaders) return;
    const cleanEmail = String(targetUser?.email || '').trim().toLowerCase();
    if (!cleanEmail) return;

    const existingLeader = leaders.find(
      (l) => String(l.email || '').trim().toLowerCase() === cleanEmail
    );
    if (existingLeader) {
      notify(`${cleanEmail} پہلے ہی لیڈر (${existingLeader.leaderCode}) ہے۔`);
      return;
    }

    setIsSaving(true);
    try {
      const leaderId = `leader_${Date.now()}`;
      const cleanPhoto =
        typeof targetUser.photoURL === 'string' && targetUser.photoURL.length > 0
          ? targetUser.photoURL
          : null;
      const createdLabel = String(new Date().toLocaleString('ur-PK'));

      let nextLeaderNum = 1;
      let nextLeaderCounterMax = 1;

      if (isFirebaseConfigured) {
        const leadersSnap = await getDocs(collection(db, 'leaders'));
        const latestLeaders = leadersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        await runTransaction(db, async (transaction) => {
          const metaRef = doc(db, 'meta', 'counters');
          const metaSnap = await transaction.get(metaRef);
          const storedLastLeader = metaSnap.exists()
            ? Number(metaSnap.data()?.lastLeaderNum || 0)
            : 0;

          const leaderSlot = getNextAvailableLeaderNumber(
            latestLeaders,
            storedLastLeader
          );
          nextLeaderNum = leaderSlot.nextNum;
          nextLeaderCounterMax = leaderSlot.nextCounterMax;

          const resolvedName =
            targetUser.displayName || cleanEmail.split('@')[0] || `Leader ${nextLeaderNum}`;

          const newLeaderObj = {
            leaderNumber: nextLeaderNum,
            leaderCode: `L-${nextLeaderNum}`,
            name: resolvedName,
            fatherName: 'درج نہیں',
            designation: 'درج نہیں',
            remarks: 'درج نہیں',
            profession: 'درج نہیں',
            education: 'درج نہیں',
            email: cleanEmail,
            phone: '03XXXXXXXXX',
            age: 'درج نہیں',
            bloodGroup: '---',
            photo: cleanPhoto,
            canCreateLeaders: false,
            createdAt: createdLabel
          };

          transaction.set(
            metaRef,
            { lastLeaderNum: nextLeaderCounterMax },
            { merge: true }
          );
          transaction.set(doc(db, 'leaders', leaderId), newLeaderObj);
        });
      } else {
        const leaderSlot = getNextAvailableLeaderNumber(
          leaders,
          counters.lastLeaderNum
        );
        nextLeaderNum = leaderSlot.nextNum;
        nextLeaderCounterMax = leaderSlot.nextCounterMax;

        const resolvedName =
          targetUser.displayName || cleanEmail.split('@')[0] || `Leader ${nextLeaderNum}`;

        const newLeaderObj = {
          id: leaderId,
          leaderNumber: nextLeaderNum,
          leaderCode: `L-${nextLeaderNum}`,
          name: resolvedName,
          fatherName: 'درج نہیں',
          designation: 'درج نہیں',
          remarks: 'درج نہیں',
          profession: 'درج نہیں',
          education: 'درج نہیں',
          email: cleanEmail,
          phone: '03XXXXXXXXX',
          age: 'درج نہیں',
          bloodGroup: '---',
          photo: cleanPhoto,
          canCreateLeaders: false,
          createdAt: createdLabel
        };
        setCounters((prev) => ({ ...prev, lastLeaderNum: nextLeaderCounterMax }));
        setLeaders((prev) =>
          [...prev, newLeaderObj].sort(
            (a, b) => Number(extractLeaderNum(a) || 0) - Number(extractLeaderNum(b) || 0)
          )
        );
      }

      notify(`${cleanEmail} کو لیڈر (L-${nextLeaderNum}) بنا دیا گیا ہے۔`);
    } catch (err) {
      notify(`لیڈر بنانے میں مسئلہ: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleLeaderCreatePermission(leaderObj) {
    if (!isSuperAdmin || !leaderObj?.id) return;
    const nextValue = !Boolean(leaderObj.canCreateLeaders);

    try {
      if (isFirebaseConfigured) {
        await setDoc(
          doc(db, 'leaders', leaderObj.id),
          { canCreateLeaders: nextValue },
          { merge: true }
        );
      } else {
        setLeaders((prev) =>
          prev.map((l) =>
            l.id === leaderObj.id ? { ...l, canCreateLeaders: nextValue } : l
          )
        );
      }
      notify(
        nextValue
          ? `${leaderObj.name} کو نئے لیڈر بنانے کی اجازت دے دی گئی ہے۔`
          : `${leaderObj.name} سے لیڈر بنانے کی اجازت ختم کر دی گئی ہے۔`
      );
    } catch (err) {
      notify(`پرمیشن اپڈیٹ کرنے میں مسئلہ: ${err.message}`);
    }
  }

  async function handleRemoveLeader(leaderObj) {
    if (!isSuperAdmin || !leaderObj?.id) return;
    try {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'leaders', leaderObj.id));
      } else {
        setLeaders((prev) => prev.filter((l) => l.id !== leaderObj.id));
      }
      notify(`${leaderObj.email} کا لیڈر اسٹیٹس ختم کر دیا گیا ہے۔`);
    } catch (err) {
      notify(`لیڈر ہٹانے میں مسئلہ: ${err.message}`);
    }
  }

  function startInlineEditMember(m) {
    if (!hasAnyRoleAccess) return;
    setInlineDeleteId(null);
    setInlineFundTarget(null);
    resetInlineEditPhotoState();
    setInlineEditState({
      kind: 'member',
      id: m.id,
      name: m.name || '',
      fatherName: m.fatherName || '',
      profession: m.profession || '',
      education: m.education || '',
      age: m.age || '',
      phone: m.phone || '',
      bloodGroup: m.bloodGroup || '---',
      familyNumber: m.familyNumber || '',
      photo: m.photo || null
    });
  }

  function startInlineEditLeader(l) {
    if (!isSuperAdmin) return;
    setInlineDeleteId(null);
    setInlineFundTarget(null);
    resetInlineEditPhotoState();
    setInlineEditState({
      kind: 'leader',
      id: l.id,
      name: l.name || '',
      fatherName: l.fatherName || '',
      designation: l.designation || '',
      remarks: l.remarks || '',
      profession: l.profession || '',
      education: l.education || '',
      age: l.age || '',
      phone: l.phone || '',
      bloodGroup: l.bloodGroup || '---',
      familyNumber: '',
      photo: l.photo || null
    });
  }

  async function handleInlineUpdateSave(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!inlineEditState || !hasAnyRoleAccess) return;

    const cleanName = String(inlineEditState.name || '').trim();
    if (!cleanName) {
      notify('نام خالی نہیں ہو سکتا۔');
      return;
    }

    let finalPhoto = inlineEditState.photo || null;
    if (editImgSrc && editImgRef.current) {
      const activeCrop = editCompletedCrop || editCrop;
      if (activeCrop) {
        finalPhoto = cropImageToCompressedDataUrl(editImgRef.current, activeCrop);
      }
    }

    const cleanFatherName = String(inlineEditState.fatherName || '').trim() || 'درج نہیں';
    const cleanProfession = String(inlineEditState.profession || '').trim() || 'درج نہیں';
    const cleanEducation = String(inlineEditState.education || '').trim() || 'درج نہیں';
    const cleanAge = String(inlineEditState.age || '').trim() || 'درج نہیں';
    const cleanPhone = String(inlineEditState.phone || '').trim() || '03XXXXXXXXX';
    const cleanBlood = String(inlineEditState.bloodGroup || '').trim() || '---';
    const cleanFamily = String(inlineEditState.familyNumber || '').trim();

    setIsSaving(true);
    try {
      if (inlineEditState.kind === 'leader') {
        if (!isSuperAdmin) return;
        const cleanDesignation =
          String(inlineEditState.designation || '').trim() || 'درج نہیں';
        const cleanRemarks = String(inlineEditState.remarks || '').trim() || 'درج نہیں';
        const patch = {
          name: cleanName,
          fatherName: cleanFatherName,
          designation: cleanDesignation,
          remarks: cleanRemarks,
          profession: cleanProfession,
          education: cleanEducation,
          age: cleanAge,
          phone: cleanPhone,
          bloodGroup: cleanBlood,
          photo: finalPhoto
        };
        if (isFirebaseConfigured) {
          await setDoc(doc(db, 'leaders', inlineEditState.id), patch, { merge: true });
        } else {
          setLeaders((prev) =>
            prev.map((l) => (l.id === inlineEditState.id ? { ...l, ...patch } : l))
          );
        }
        notify(`لیڈر "${cleanName}" کی تفصیل اور تصویر اپڈیٹ ہو گئی۔`);
      } else {
        const patch = {
          name: cleanName,
          fatherName: cleanFatherName,
          profession: cleanProfession,
          education: cleanEducation,
          age: cleanAge,
          phone: cleanPhone,
          bloodGroup: cleanBlood,
          familyNumber: cleanFamily,
          photo: finalPhoto
        };
        if (isFirebaseConfigured) {
          await setDoc(doc(db, 'members', inlineEditState.id), patch, { merge: true });
        } else {
          setMembers((prev) =>
            prev.map((m) => (m.id === inlineEditState.id ? { ...m, ...patch } : m))
          );
        }
        if (previewCard.code && previewCard.name === cleanName) {
          setCroppedImage(finalPhoto);
        }
        notify(`ممبر "${cleanName}" کی تفصیل اور تصویر اپڈیٹ ہو گئی۔`);
      }
      clearInlineEdit();
    } catch (err) {
      notify(`اپڈیٹ کرنے میں مسئلہ: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!hasAnyRoleAccess) return;

    if (!memberForm.name.trim()) {
      notify('براہِ کرم ممبر کا نام درج کریں۔');
      return;
    }

    setIsSaving(true);
    try {
      const addedByLeaderCode =
        roleMode === 'leader' && matchedLeader ? String(matchedLeader.leaderCode || '') : '';
      const addedByName = currentAdderName;

      const memberId = `member_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const cleanName = String(memberForm.name.trim());
      const cleanFatherName = String(memberForm.fatherName.trim() || 'درج نہیں');
      const cleanProfession = String(memberForm.profession.trim() || 'درج نہیں');
      const cleanEducation = String(memberForm.education.trim() || 'درج نہیں');
      const cleanAge = String(memberForm.age.trim() || 'درج نہیں');
      const cleanPhone = String(memberForm.phone.trim() || '03XXXXXXXXX');
      const cleanBlood = String(memberForm.bloodGroup.trim() || '---');
      const cleanFamily = String(memberForm.familyNumber.trim() || '');
      const cleanPhoto =
        typeof croppedImage === 'string' && croppedImage.length > 0 ? croppedImage : null;
      const createdLabel = String(new Date().toLocaleString('ur-PK'));
      const createdMs = Number(Date.now());

      let assignedNum = 1;
      let finalCode = formatMemberCode(1);

      if (isFirebaseConfigured) {
        const membersSnap = await getDocs(collection(db, 'members'));
        const latestMembers = membersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        await runTransaction(db, async (transaction) => {
          const metaRef = doc(db, 'meta', 'counters');
          const metaSnap = await transaction.get(metaRef);
          const storedLast = metaSnap.exists()
            ? Number(metaSnap.data()?.lastMemberNum || 0)
            : 0;

          const { nextNum, nextCounterMax } = getNextAvailableMemberNumber(
            latestMembers,
            storedLast
          );
          assignedNum = nextNum;
          finalCode = formatMemberCode(assignedNum);

          const newMemberDoc = {
            memberNumber: assignedNum,
            code: finalCode,
            leaderCode: addedByLeaderCode,
            name: cleanName,
            fatherName: cleanFatherName,
            profession: cleanProfession,
            education: cleanEducation,
            age: cleanAge,
            phone: cleanPhone,
            bloodGroup: cleanBlood,
            familyNumber: cleanFamily,
            photo: cleanPhoto,
            addedBy: addedByName,
            addedByRole: String(roleMode),
            createdAt: createdLabel,
            createdAtMs: createdMs
          };

          transaction.set(metaRef, { lastMemberNum: nextCounterMax }, { merge: true });
          transaction.set(doc(db, 'members', memberId), newMemberDoc);
        });
      } else {
        const { nextNum, nextCounterMax } = getNextAvailableMemberNumber(
          members,
          counters.lastMemberNum
        );
        assignedNum = nextNum;
        finalCode = formatMemberCode(assignedNum);

        const newMemberDoc = {
          id: memberId,
          memberNumber: assignedNum,
          code: finalCode,
          leaderCode: addedByLeaderCode,
          name: cleanName,
          fatherName: cleanFatherName,
          profession: cleanProfession,
          education: cleanEducation,
          age: cleanAge,
          phone: cleanPhone,
          bloodGroup: cleanBlood,
          familyNumber: cleanFamily,
          photo: cleanPhoto,
          addedBy: addedByName,
          addedByRole: String(roleMode),
          createdAt: createdLabel,
          createdAtMs: createdMs
        };

        setCounters((prev) => ({ ...prev, lastMemberNum: nextCounterMax }));
        setMembers((prev) =>
          [...prev, newMemberDoc].sort(
            (a, b) => Number(extractMemberNum(a) || 0) - Number(extractMemberNum(b) || 0)
          )
        );
      }

      setPreviewCard({
        name: cleanName,
        fatherName: cleanFatherName,
        profession: cleanProfession,
        education: cleanEducation,
        age: cleanAge,
        phone: cleanPhone,
        bloodGroup: cleanBlood,
        familyNumber: cleanFamily,
        addedBy: addedByName,
        code: finalCode,
        cardTheme: 'blue'
      });

      setMemberForm({
        name: '',
        fatherName: '',
        profession: '',
        education: '',
        age: '',
        phone: '',
        bloodGroup: '---',
        familyNumber: ''
      });
      setImgSrc('');
      setCompletedCrop(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      notify(`ممبر "${cleanName}" (${finalCode}) کے ساتھ محفوظ ہو گیا۔`);
    } catch (err) {
      notify(`ممبر محفوظ کرنے میں مسئلہ: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmRemoveMember(member) {
    if (!member || !hasAnyRoleAccess) return;
    const removerLabel =
      roleMode === 'leader' && matchedLeader
        ? `${matchedLeader.name} (${matchedLeader.leaderCode})`
        : 'سپر ایڈمن';

    const { id: _ignoreId, ...restMember } = member;
    const removedRecord = {
      ...restMember,
      removedBy: String(removerLabel),
      removedAt: String(new Date().toLocaleString('ur-PK')),
      removedAtMs: Number(Date.now()),
      superAdminAlertUnread: true
    };

    try {
      if (isFirebaseConfigured) {
        await setDoc(doc(db, 'removedHistory', member.id), removedRecord, { merge: true });
        await deleteDoc(doc(db, 'members', member.id));
      } else {
        setRemovedHistory((prev) => [{ id: member.id, ...removedRecord }, ...prev]);
        setMembers((prev) => prev.filter((m) => m.id !== member.id));
      }
      setInlineDeleteId(null);
      notify(`"${member.name}" (${member.code}) ڈیلیٹ کر دیے گئے؛ سپر ایڈمن نوٹیفکیشن میں بھیج دیا گیا ہے۔`);
    } catch (err) {
      notify(`ڈیلیٹ کرنے میں مسئلہ: ${err.message}`);
    }
  }

  async function handleRestoreMember(item) {
    if (!isSuperAdmin) return;
    const {
      id: _id,
      removedBy,
      removedAt,
      removedAtMs,
      superAdminAlertUnread,
      ...cleanMember
    } = item;

    try {
      if (isFirebaseConfigured) {
        await setDoc(doc(db, 'members', item.id), cleanMember, { merge: true });
        await deleteDoc(doc(db, 'removedHistory', item.id));
      } else {
        setMembers((prev) => [{ id: item.id, ...cleanMember }, ...prev]);
        setRemovedHistory((prev) => prev.filter((r) => r.id !== item.id));
      }
      notify(`"${cleanMember.name}" (${cleanMember.code}) دوبارہ ایڈ کر دیے گئے ہیں۔`);
    } catch (err) {
      notify(`دوبارہ ایڈ کرنے میں مسئلہ: ${err.message}`);
    }
  }

  async function handlePermanentDelete(item) {
    if (!isSuperAdmin) return;
    try {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'removedHistory', item.id));
      } else {
        setRemovedHistory((prev) => prev.filter((r) => r.id !== item.id));
      }
      notify(`"${item.name}" کا ریکارڈ ہمیشہ کے لیے ڈیلیٹ کر دیا گیا ہے۔`);
    } catch (err) {
      notify(`ڈیلیٹ کرنے میں مسئلہ: ${err.message}`);
    }
  }

  function selectMemberForCard(m) {
    if (!hasAnyRoleAccess) return;
    const isLeaderItem = m._sourceType === 'leader';
    const num = extractMemberNum(m);
    setPreviewCard({
      name: m.name || '',
      fatherName: m.fatherName || '',
      profession: m.profession || '',
      education: m.education || '',
      age: m.age || '',
      phone: m.phone || '',
      bloodGroup: m.bloodGroup || '---',
      familyNumber: isLeaderItem ? '' : m.familyNumber || '',
      addedBy: m.addedBy || 'سپر ایڈمن',
      code: isLeaderItem
        ? m.code || m.leaderCode || 'L-1'
        : num
          ? formatMemberCode(num)
          : m.code || formatMemberCode(1),
      cardTheme: isLeaderItem ? 'gold' : 'blue'
    });
    setCroppedImage(m.photo || null);
  }

  const downloadCard = async () => {
    if (!hasAnyRoleAccess) return;

    const width = 360;
    const height = 520;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(scale, scale);

    const isGold = previewCard.cardTheme === 'gold';
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    if (isGold) {
      bgGrad.addColorStop(0, '#5c3d00');
      bgGrad.addColorStop(0.5, '#9a6b0c');
      bgGrad.addColorStop(1, '#c89116');
    } else {
      bgGrad.addColorStop(0, '#0d1b38');
      bgGrad.addColorStop(0.55, '#162b52');
      bgGrad.addColorStop(1, '#1f3c6e');
    }

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = isGold ? '#ffe58f' : '#e5c158';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, width - 16, height - 16);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = isGold ? '#fff3b0' : '#ffd700';
    ctx.font = `bold 20px ${URDU_FONT_FAMILY}`;
    ctx.fillText('مغل کمیونٹی - بھکھی', width / 2, 44);

    ctx.fillStyle = isGold ? '#fff8dc' : '#dbeafe';
    ctx.font = `14px ${URDU_FONT_FAMILY}`;
    ctx.fillText(`تفصیل: ${previewCard.code || ''}`, width / 2, 70);

    const avatarRadius = 56;
    const avatarCenterY = 142;

    if (croppedImage) {
      try {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = croppedImage;
        });

        ctx.save();
        ctx.beginPath();
        ctx.arc(width / 2, avatarCenterY, avatarRadius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(
          img,
          width / 2 - avatarRadius,
          avatarCenterY - avatarRadius,
          avatarRadius * 2,
          avatarRadius * 2
        );
        ctx.restore();
      } catch {
        ctx.save();
        ctx.beginPath();
        ctx.arc(width / 2, avatarCenterY, avatarRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#091326';
        ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.arc(width / 2, avatarCenterY, avatarRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#091326';
      ctx.fill();
      ctx.fillStyle = '#dbeafe';
      ctx.font = `13px ${URDU_FONT_FAMILY}`;
      ctx.fillText('تصویر نہیں', width / 2, avatarCenterY + 5);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(width / 2, avatarCenterY, avatarRadius, 0, Math.PI * 2);
    ctx.strokeStyle = isGold ? '#fff3b0' : '#ffd700';
    ctx.lineWidth = 3;
    ctx.stroke();

    const rows = [
      ['نام', previewCard.name],
      ['ولدیت', previewCard.fatherName],
      ['شعبہ', previewCard.profession],
      ['تعلیم', previewCard.education],
      ['عمر', previewCard.age],
      ['فون', previewCard.phone],
      ['بلڈ گروپ', previewCard.bloodGroup],
      ['خاندان', previewCard.familyNumber],
      ['ایڈ از', previewCard.addedBy || 'سپر ایڈمن']
    ].filter(([, val]) => String(val || '').trim() !== '');

    let currentY = 228;
    ctx.textAlign = 'right';

    for (const [label, val] of rows) {
      if (currentY > height - 24) break;
      ctx.fillStyle = isGold ? '#fff3b0' : '#ffd700';
      ctx.font = `bold 14px ${URDU_FONT_FAMILY}`;
      const labelStr = `${label}: `;
      ctx.fillText(labelStr, width - 26, currentY);

      const labelWidth = ctx.measureText(labelStr).width;
      ctx.fillStyle = '#ffffff';
      ctx.font = `14px ${URDU_FONT_FAMILY}`;
      ctx.fillText(String(val), width - 26 - labelWidth, currentY);

      currentY += 28;
    }

    const png = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = png;
    link.download = `${previewCard.code || 'Member'}_Mughal_Community.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('کارڈ کی امیج ڈاؤن لوڈ ہو گئی ہے۔');
  };

  function renderPersonAvatar({ photo, name, size = 44, borderColor = '#ffd700' }) {
    return (
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          overflow: 'hidden',
          border: `2px solid ${borderColor}`,
          background: '#0d1b38',
          color: '#ffd700',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontWeight: 'bold',
          fontSize: `${Math.max(12, Math.round(size * 0.36))}px`
        }}
      >
        {photo ? (
          <img
            src={photo}
            alt={name || 'تصویر'}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <span>{String(name || 'M').trim().charAt(0) || 'M'}</span>
        )}
      </div>
    );
  }

  function renderProfileCard({
    idKey,
    theme = 'blue',
    titleLabel,
    codeText,
    photo,
    name,
    fatherName,
    designation,
    remarks,
    profession,
    education,
    age,
    phone,
    bloodGroup,
    familyNumber,
    addedBy,
    extraFooter,
    onViewCard,
    onStartInlineEdit,
    onConfirmInlineDelete,
    showAdminControls = false,
    showFamilyField = true,
    roleType = 'member'
  }) {
    const isGold = theme === 'gold';
    const isLeaderCard = roleType === 'leader';
    const waUrl = formatWhatsAppLink(phone);

    const isEditingThisCard =
      Boolean(inlineEditState) && String(inlineEditState.id) === String(idKey);
    const isDeletingThisCard = String(inlineDeleteId) === String(idKey);
    const isAddingFundThisCard =
      Boolean(inlineFundTarget) && String(inlineFundTarget.id) === String(idKey);

    const activeDisplayPhoto = isEditingThisCard
      ? inlineEditState.photo
      : photo;

    const cardBg = isGold
      ? 'linear-gradient(155deg, #5c3d00, #9a6b0c, #c89116)'
      : 'linear-gradient(155deg, #0d1b38, #162b52, #1f3c6e)';

    const borderColor = isGold ? '#ffe58f' : '#e5c158';
    const headingGold = isGold ? '#fff3b0' : '#ffd700';
    const subTextColor = isGold ? '#fff8dc' : '#dbeafe';
    const chipBg = isGold
      ? 'rgba(255, 248, 220, 0.10)'
      : 'rgba(255, 255, 255, 0.07)';
    const chipBorder = isGold
      ? '1px solid rgba(255, 229, 143, 0.28)'
      : '1px solid rgba(255, 215, 0, 0.22)';

    const inputStyle = {
      width: '100%',
      padding: '4px 7px',
      borderRadius: '6px',
      border: '1px solid #ffd700',
      background: '#ffffff',
      color: '#0d1b38',
      fontSize: '12px',
      fontFamily: URDU_FONT_FAMILY,
      boxSizing: 'border-box'
    };

    const renderField = (label, value, editKey = null, allowFullWrap = false) => (
      <div
        title={value || ''}
        style={{
          display: 'flex',
          alignItems: allowFullWrap ? 'flex-start' : 'center',
          gap: '6px',
          padding: '6px 9px',
          borderRadius: '8px',
          background: chipBg,
          border: chipBorder,
          fontSize: '13px',
          lineHeight: 2.0,
          minWidth: 0,
          gridColumn: allowFullWrap ? '1 / -1' : 'auto'
        }}
      >
        <span
          style={{
            color: headingGold,
            fontWeight: 'bold',
            flexShrink: 0
          }}
        >
          {label}:
        </span>
        {isEditingThisCard && editKey ? (
          editKey === 'bloodGroup' ? (
            <select
              aria-label={label}
              value={inlineEditState.bloodGroup ?? '---'}
              onChange={(e) =>
                setInlineEditState((prev) => ({
                  ...prev,
                  bloodGroup: e.target.value
                }))
              }
              style={inputStyle}
            >
              {BLOOD_GROUP_OPTIONS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              aria-label={label}
              value={inlineEditState[editKey] ?? ''}
              onChange={(e) =>
                setInlineEditState((prev) => ({ ...prev, [editKey]: e.target.value }))
              }
              style={inputStyle}
            />
          )
        ) : (
          <span
            style={{
              color: '#ffffff',
              fontWeight: 500,
              whiteSpace: allowFullWrap ? 'normal' : 'nowrap',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
              overflow: allowFullWrap ? 'visible' : 'hidden',
              textOverflow: allowFullWrap ? 'clip' : 'ellipsis'
            }}
          >
            {value || '---'}
          </span>
        )}
      </div>
    );

    return (
      <div
        key={idKey}
        style={{
          width: '100%',
          maxWidth: '340px',
          margin: '0 auto',
          padding: '18px 16px',
          borderRadius: '16px',
          background: cardBg,
          color: '#ffffff',
          boxSizing: 'border-box',
          border: `2px solid ${borderColor}`,
          boxShadow: '0 10px 24px rgba(13, 27, 56, 0.22)',
          fontFamily: URDU_FONT_FAMILY
        }}
      >
        <div
          style={{
            fontSize: '16px',
            fontWeight: 'bold',
            color: headingGold,
            textAlign: 'center',
            lineHeight: 2.1
          }}
        >
          مغل کمیونٹی - بھکھی
        </div>

        <div
          style={{
            fontSize: '12px',
            textAlign: 'center',
            color: subTextColor,
            marginBottom: '12px',
            lineHeight: 2.0
          }}
        >
          {titleLabel}: <strong style={{ color: '#ffffff' }}>{codeText}</strong>
        </div>

        <div
          style={{
            width: '126px',
            height: '126px',
            margin: '0 auto 12px',
            borderRadius: '50%',
            overflow: 'hidden',
            border: `3px solid ${headingGold}`,
            background: isGold ? '#3b2600' : '#091326',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)'
          }}
        >
          {activeDisplayPhoto ? (
            <img
              src={activeDisplayPhoto}
              alt={name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <span style={{ fontSize: '12px', color: subTextColor }}>تصویر نہیں</span>
          )}
        </div>

        {isEditingThisCard && (
          <div
            style={{
              marginBottom: '12px',
              padding: '10px',
              borderRadius: '10px',
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid #ffd700',
              textAlign: 'center'
            }}
          >
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 'bold',
                color: '#ffd700',
                marginBottom: '6px'
              }}
            >
              تصویر تبدیل / ایڈٹ کریں:
            </label>
            <input
              ref={editFileInputRef}
              type="file"
              accept="image/*"
              onChange={onSelectEditFile}
              style={{
                width: '100%',
                fontSize: '11px',
                color: '#ffffff',
                marginBottom: editImgSrc ? '8px' : '0'
              }}
            />

            {editImgSrc && (
              <div style={{ marginTop: '6px' }}>
                <ReactCrop
                  crop={editCrop}
                  onChange={(_, percentCrop) => setEditCrop(percentCrop)}
                  onComplete={(c) => setEditCompletedCrop(c)}
                  aspect={1}
                >
                  <img
                    ref={editImgRef}
                    src={editImgSrc}
                    alt="Edit crop preview"
                    onLoad={onEditImageLoad}
                    style={{ maxHeight: '190px', maxWidth: '100%' }}
                  />
                </ReactCrop>
                <div
                  style={{
                    marginTop: '8px',
                    display: 'flex',
                    gap: '6px',
                    justifyContent: 'center',
                    flexWrap: 'wrap'
                  }}
                >
                  <button
                    type="button"
                    onClick={handleApplyEditCrop}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: 'none',
                      background: '#ffd700',
                      color: '#0d1b38',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      fontSize: '11px'
                    }}
                  >
                    کراپ سیٹ کریں
                  </button>
                  <button
                    type="button"
                    onClick={resetInlineEditPhotoState}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#0d1b38',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      fontSize: '11px'
                    }}
                  >
                    فوٹو کینسل
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            columnGap: '12px',
            rowGap: '14px',
            textAlign: 'right'
          }}
        >
          {renderField('نام', name, 'name', true)}
          {renderField('ولدیت', fatherName, 'fatherName', true)}
          {isLeaderCard &&
            renderField('کمیونٹی میں عہدہ', designation, 'designation', true)}
          {renderField('شعبہ', profession, 'profession')}
          {renderField('تعلیم', education, 'education')}
          {renderField('عمر', age, 'age')}
          {renderField('فون', phone, 'phone')}
          {renderField('بلڈ گروپ', bloodGroup, 'bloodGroup')}
          {showFamilyField &&
            (isEditingThisCard || familyNumber) &&
            renderField('خاندان', familyNumber, 'familyNumber')}
          {addedBy && renderField('ایڈ از', addedBy)}
          {isLeaderCard && renderField('ریمارکس', remarks, 'remarks', true)}
        </div>

        {isEditingThisCard && (
          <div
            style={{
              marginTop: '12px',
              display: 'flex',
              gap: '8px',
              justifyContent: 'center'
            }}
          >
            <button
              type="button"
              disabled={isSaving}
              onClick={handleInlineUpdateSave}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: '#16a34a',
                color: '#ffffff',
                fontWeight: 'bold',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              {isSaving ? 'اپ ڈیٹ ہو رہا ہے...' : 'اپ ڈیٹ'}
            </button>
            <button
              type="button"
              onClick={clearInlineEdit}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#0d1b38',
                fontWeight: 'bold',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              منسوخ
            </button>
          </div>
        )}

        {isDeletingThisCard && (
          <div
            style={{
              marginTop: '12px',
              padding: '10px',
              borderRadius: '10px',
              background: 'rgba(127, 29, 29, 0.92)',
              border: '1px solid #fca5a5',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '8px' }}>
              کیا آپ واقعی "{name}" کو ڈیلیٹ کرنا چاہتے ہیں؟
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={onConfirmInlineDelete}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                کنفرم ڈیلیٹ
              </button>
              <button
                type="button"
                onClick={() => setInlineDeleteId(null)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0d1b38',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                منسوخ
              </button>
            </div>
          </div>
        )}

        {isAddingFundThisCard && (
          <form
            onSubmit={handleSaveFundEntry}
            style={{
              marginTop: '12px',
              padding: '10px',
              borderRadius: '10px',
              background: 'rgba(15, 23, 42, 0.88)',
              border: '1px solid #ffd700',
              display: 'grid',
              gap: '8px'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}
            >
              {renderPersonAvatar({
                photo: inlineFundTarget.photo,
                name: inlineFundTarget.name,
                size: 42,
                borderColor: '#ffd700'
              })}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#ffd700' }}>
                  {inlineFundTarget.name}
                </div>
                {inlineFundTarget.code && (
                  <div style={{ fontSize: '11px', color: '#e2e8f0' }}>
                    {inlineFundTarget.code} — فنڈ شامل کریں (Rs.)
                  </div>
                )}
              </div>
            </div>
            <input
              type="number"
              min="1"
              step="any"
              value={fundAmountInput}
              onChange={(e) => setFundAmountInput(e.target.value)}
              placeholder="رقم روپیز میں لکھیں (Rs.)"
              required
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#0d1b38',
                fontSize: '12px',
                boxSizing: 'border-box'
              }}
            />
            <input
              type="text"
              value={fundRemarkInput}
              onChange={(e) => setFundRemarkInput(e.target.value)}
              placeholder="ریمارکس / تفصیل (اختیاری)"
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#0d1b38',
                fontSize: '12px',
                fontFamily: URDU_FONT_FAMILY,
                boxSizing: 'border-box'
              }}
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  padding: '5px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                {isSaving ? 'ایڈ ہو رہا ہے...' : 'ایڈ'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInlineFundTarget(null);
                  setFundAmountInput('');
                  setFundRemarkInput('');
                }}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0d1b38',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                منسوخ
              </button>
            </div>
          </form>
        )}

        {waUrl && !isEditingThisCard && (
          <div
            style={{
              marginTop: '12px',
              display: 'flex',
              justifyContent: 'center'
            }}
          >
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                background: '#25D366',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: '12px',
                fontWeight: 'bold',
                lineHeight: 1.6,
                boxShadow: '0 2px 6px rgba(37, 211, 102, 0.35)'
              }}
            >
              <WhatsAppIcon size={15} />
              <span>واٹس ایپ</span>
            </a>
          </div>
        )}

        {extraFooter && (
          <div
            style={{
              marginTop: '10px',
              fontSize: '11px',
              color: subTextColor,
              lineHeight: 2.0,
              textAlign: 'center'
            }}
          >
            {extraFooter}
          </div>
        )}

        {showAdminControls &&
          hasAnyRoleAccess &&
          !isEditingThisCard &&
          !isDeletingThisCard &&
          !isAddingFundThisCard && (
            <div
              style={{
                marginTop: '14px',
                display: 'flex',
                gap: '8px',
                justifyContent: 'center',
                flexWrap: 'wrap'
              }}
            >
              {onViewCard && (
                <button
                  type="button"
                  onClick={onViewCard}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#ffd700',
                    color: '#0d1b38',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  کارڈ دیکھیں
                </button>
              )}
              {onStartInlineEdit && (
                <button
                  type="button"
                  onClick={onStartInlineEdit}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#38bdf8',
                    color: '#082f49',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  ایڈٹ
                </button>
              )}
              {onConfirmInlineDelete && (
                <button
                  type="button"
                  onClick={() => {
                    clearInlineEdit();
                    setInlineFundTarget(null);
                    setInlineDeleteId(idKey);
                  }}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#ef4444',
                    color: '#ffffff',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  ڈیلیٹ
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  openInlineFundBox({ idKey, name, codeText, roleType, photo })
                }
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#22c55e',
                  color: '#052e16',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                ایڈ فنڈ
              </button>
            </div>
          )}
      </div>
    );
  }

  const leaderAsMemberEntries = leaders.map((l) => {
    const lNum = extractLeaderNum(l);
    return {
      ...l,
      id: l.id,
      _sourceType: 'leader',
      _leaderObj: l,
      _cardTheme: 'gold',
      _roleType: 'leader',
      code: l.leaderCode || (lNum ? `L-${lNum}` : 'L-1'),
      addedBy: l.addedBy || 'سپر ایڈمن'
    };
  });

  const combinedMembersWithLeaders = [...members, ...leaderAsMemberEntries];

  const visibleMembers = combinedMembersWithLeaders.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    const isLeaderItem = m._sourceType === 'leader';
    const num = extractMemberNum(m);
    const displayCode = isLeaderItem
      ? String(m.code || '')
      : num
        ? formatMemberCode(num)
        : String(m.code || '');

    const matchesSearch =
      !q ||
      String(m.name || '').toLowerCase().includes(q) ||
      String(m.fatherName || '').toLowerCase().includes(q) ||
      String(m.designation || '').toLowerCase().includes(q) ||
      String(m.remarks || '').toLowerCase().includes(q) ||
      String(m.profession || '').toLowerCase().includes(q) ||
      String(m.education || '').toLowerCase().includes(q) ||
      displayCode.toLowerCase().includes(q) ||
      String(m.code || '').toLowerCase().includes(q) ||
      String(m.phone || '').toLowerCase().includes(q) ||
      String(m.familyNumber || '').toLowerCase().includes(q);

    const matchesFamily =
      familyFilter === 'ALL' ||
      (!isLeaderItem && String(m.familyNumber || '') === familyFilter);

    return matchesSearch && matchesFamily;
  });

  const bloodFilteredMembers = combinedMembersWithLeaders.filter((m) => {
    const memberBg = String(m.bloodGroup || '---').trim();
    if (selectedBloodGroupFilter === 'ALL') return true;
    return memberBg === selectedBloodGroupFilter;
  });

  const uniqueFamilies = Array.from(
    new Set(members.map((m) => String(m.familyNumber || '').trim()).filter(Boolean))
  );

  const sortedFunds = [...fundsList].sort(
    (a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0)
  );
  const sortedConsumedFunds = [...consumedFundsList].sort(
    (a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0)
  );

  const totalCollectedFunds = sortedFunds.reduce(
    (sum, f) => sum + Number(f.amount || 0),
    0
  );
  const totalConsumedFunds = sortedConsumedFunds.reduce(
    (sum, c) => sum + Number(c.amount || 0),
    0
  );
  const remainingFunds = totalCollectedFunds - totalConsumedFunds;

  const activeHeadlineQuote = TOP_HEADLINE_QUOTES[headlineIndex] || TOP_HEADLINE_QUOTES[0];
  const currentActiveNotification =
    activeNotifications[notificationIndex] || activeNotifications[0] || null;

  const singleLineMenuRowStyle = (isActive, accentColor = '#ffd700') => ({
    width: '100%',
    padding: '7px 12px',
    border: 'none',
    borderRight: isActive ? `4px solid ${accentColor}` : '4px solid transparent',
    background: isActive ? 'rgba(255, 215, 0, 0.16)' : 'transparent',
    color: isActive ? '#ffd700' : '#f8fafc',
    fontWeight: isActive ? 'bold' : 600,
    fontSize: '13px',
    fontFamily: URDU_FONT_FAMILY,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    cursor: 'pointer',
    textAlign: 'right',
    boxSizing: 'border-box'
  });

  if (authLoading) {
    return (
      <div
        dir="rtl"
        style={{
          padding: '40px',
          textAlign: 'center',
          fontFamily: URDU_FONT_FAMILY
        }}
      >
        لوڈ ہو رہا ہے...
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        background: '#f1f5f9',
        fontFamily: URDU_FONT_FAMILY,
        paddingBottom: '34px'
      }}
    >
      <style>{`
        @keyframes mcTickerScroll {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes mcMughalColorFlow {
          0% {
            background-position: 0% 50%;
          }
          100% {
            background-position: 300% 50%;
          }
        }
      `}</style>

      <div
        onMouseEnter={() => setIsHeadlinePaused(true)}
        onMouseLeave={() => setIsHeadlinePaused(false)}
        style={{
          background: 'linear-gradient(90deg, #7f1d1d, #991b1b, #7f1d1d)',
          color: '#ffffff',
          borderBottom: '1px solid #ffd700',
          padding: '6px 12px',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontFamily: URDU_FONT_FAMILY
        }}
      >
        <span
          style={{
            background: '#ffd700',
            color: '#0d1b38',
            fontWeight: 'bold',
            fontSize: '12px',
            padding: '2px 10px',
            borderRadius: '6px',
            flexShrink: 0
          }}
        >
          اتحاد ({headlineIndex + 1}/{TOP_HEADLINE_QUOTES.length})
        </span>

        <div style={{ overflow: 'hidden', flex: 1 }}>
          <div
            key={headlineIndex}
            onAnimationIteration={() =>
              setHeadlineIndex((prev) => (prev + 1) % TOP_HEADLINE_QUOTES.length)
            }
            style={{
              display: 'inline-block',
              fontSize: '13px',
              fontWeight: 'bold',
              color: '#fffbeb',
              animation: 'mcTickerScroll 11s linear infinite',
              animationPlayState: isHeadlinePaused ? 'paused' : 'running'
            }}
          >
            {activeHeadlineQuote}
          </div>
        </div>
      </div>

      {currentActiveNotification && (
        <div
          onMouseEnter={() => setIsNotifPaused(true)}
          onMouseLeave={() => setIsNotifPaused(false)}
          style={{
            background: '#050505',
            color: '#ffffff',
            borderBottom: '1px solid #475569',
            padding: '6px 12px',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontFamily: URDU_FONT_FAMILY
          }}
        >
          <span
            style={{
              background: '#ffffff',
              color: '#050505',
              fontWeight: 'bold',
              fontSize: '12px',
              padding: '2px 10px',
              borderRadius: '6px',
              flexShrink: 0
            }}
          >
            نوٹیفیکیشن ({notificationIndex + 1}/{activeNotifications.length})
          </span>

          <div style={{ overflow: 'hidden', flex: 1 }}>
            <div
              key={`${currentActiveNotification.id}_${notificationIndex}`}
              onAnimationIteration={() =>
                setNotificationIndex(
                  (prev) => (prev + 1) % activeNotifications.length
                )
              }
              style={{
                display: 'inline-block',
                fontSize: '13px',
                fontWeight: 'bold',
                color: '#ffffff',
                animation: 'mcTickerScroll 40s linear infinite',
                animationPlayState: isNotifPaused ? 'paused' : 'running'
              }}
            >
              {currentActiveNotification.text}
            </div>
          </div>

          {hasAnyRoleAccess &&
            (isSuperAdmin ||
              String(currentActiveNotification.createdByEmail || '')
                .trim()
                .toLowerCase() === userEmail) && (
              <button
                type="button"
                onClick={() => handleDeleteNotification(currentActiveNotification)}
                title="نوٹیفیکیشن ختم کریں"
                style={{
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: '1px solid #ef4444',
                  background: '#991b1b',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                ختم
              </button>
            )}
        </div>
      )}

      <header
        style={{
          background: '#0d1b38',
          color: '#ffffff',
          padding: '6px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
          borderTop: '2px solid #ffd700',
          borderBottom: '2px solid #ffd700',
          position: 'relative',
          minHeight: '46px'
        }}
      >
        <button
          type="button"
          onClick={() => {
            setIsNavMenuOpen((prev) => !prev);
            setIsProfileMenuOpen(false);
          }}
          aria-label="مینیو"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '7px',
            border: '1px solid #ffd700',
            background: isNavMenuOpen ? '#ffd700' : 'transparent',
            color: isNavMenuOpen ? '#0d1b38' : '#ffd700',
            fontWeight: 'bold',
            fontSize: '15px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          ☰
        </button>

        <div
          style={{
            flex: 1,
            minWidth: 0,
            textAlign: 'center',
            padding: '0 4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <span
            dir="rtl"
            style={{
              fontFamily: URDU_FONT_FAMILY,
              fontSize: 'clamp(11px, 3.6vw, 20px)',
              fontWeight: 900,
              lineHeight: 1.85,
              whiteSpace: 'nowrap',
              backgroundImage:
                'linear-gradient(90deg, #fde047, #fb7185, #38bdf8, #34d399, #c084fc, #fb923c, #fde047)',
              backgroundSize: '300% 100%',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              WebkitTextFillColor: 'transparent',
              animation: 'mcMughalColorFlow 4.5s linear infinite'
            }}
          >
            Mughal-Community-Bhikhi
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexShrink: 0
          }}
        >
          {user ? (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  setIsProfileMenuOpen((prev) => !prev);
                  setIsNavMenuOpen(false);
                }}
                aria-label="پروفائل مینیو"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  padding: 0,
                  border: '2px solid #ffd700',
                  background: '#1e293b',
                  color: '#ffd700',
                  overflow: 'hidden',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '13px'
                }}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'پروفائل'}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span>
                    {String(user.displayName || user.email || 'U')
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                )}
              </button>

              {isProfileMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '40px',
                    left: 0,
                    minWidth: '185px',
                    background: '#0d1b38',
                    color: '#ffffff',
                    border: '1px solid #ffd700',
                    borderRadius: '10px',
                    padding: '8px 10px',
                    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.35)',
                    zIndex: 1200,
                    textAlign: 'right'
                  }}
                >
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#ffd700',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {user.displayName || user.email}
                  </div>
                  <div style={{ fontSize: '11px', color: '#cbd5e1', marginBottom: '6px' }}>
                    {isSuperAdmin ? 'سپر ایڈمن' : isLeader ? 'لیڈر' : 'ممبر / صارف'}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      padding: '5px 10px',
                      borderRadius: '6px',
                      border: 'none',
                      background: '#dc2626',
                      color: '#ffffff',
                      fontWeight: 'bold',
                      fontSize: '12px',
                      cursor: 'pointer',
                      fontFamily: URDU_FONT_FAMILY
                    }}
                  >
                    لاگ آؤٹ
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleLogin}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#0d1b38',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '12px',
                whiteSpace: 'nowrap',
                fontFamily: URDU_FONT_FAMILY
              }}
            >
              گوگل لاگ ان
            </button>
          )}
        </div>
      </header>

      {isNavMenuOpen && (
        <div
          style={{
            background: '#162b52',
            borderBottom: '2px solid #ffd700',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 8px 20px rgba(13, 27, 56, 0.25)'
          }}
        >
          <button
            type="button"
            onClick={() => selectSection('member_view')}
            style={singleLineMenuRowStyle(activeSection === 'member_view')}
          >
            <span>ممبران ({combinedMembersWithLeaders.length})</span>
            {activeSection === 'member_view' && (
              <span style={{ fontSize: '11px' }}>فعال</span>
            )}
          </button>

          <div style={{ height: '1px', background: 'rgba(255, 215, 0, 0.18)' }} />

          <button
            type="button"
            onClick={() => selectSection('blood_group_view')}
            style={singleLineMenuRowStyle(activeSection === 'blood_group_view')}
          >
            <span>بلڈ گروپ ڈیٹیلز</span>
            {activeSection === 'blood_group_view' && (
              <span style={{ fontSize: '11px' }}>فعال</span>
            )}
          </button>

          <div style={{ height: '1px', background: 'rgba(255, 215, 0, 0.18)' }} />

          <button
            type="button"
            onClick={() => selectSection('funds_view')}
            style={singleLineMenuRowStyle(activeSection === 'funds_view')}
          >
            <span>فنڈز ڈیٹیل ({sortedFunds.length})</span>
            {activeSection === 'funds_view' && (
              <span style={{ fontSize: '11px' }}>فعال</span>
            )}
          </button>

          <div style={{ height: '1px', background: 'rgba(255, 215, 0, 0.18)' }} />

          <button
            type="button"
            onClick={() => selectSection('leaders_public_view')}
            style={singleLineMenuRowStyle(activeSection === 'leaders_public_view')}
          >
            <span>لیڈرز سیکشن ({leaders.length})</span>
            {activeSection === 'leaders_public_view' && (
              <span style={{ fontSize: '11px' }}>فعال</span>
            )}
          </button>

          {hasAnyRoleAccess && (
            <>
              <div style={{ height: '1px', background: 'rgba(255, 215, 0, 0.35)' }} />

              {(isLeader || isSuperAdmin) && (
                <>
                  <button
                    type="button"
                    onClick={() => selectSection('leader_view')}
                    style={singleLineMenuRowStyle(activeSection === 'leader_view')}
                  >
                    <span>لیڈر پینل</span>
                    {activeSection === 'leader_view' && (
                      <span style={{ fontSize: '11px' }}>فعال</span>
                    )}
                  </button>
                  <div
                    style={{ height: '1px', background: 'rgba(255, 215, 0, 0.18)' }}
                  />
                </>
              )}

              {isSuperAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => selectSection('admin_panel')}
                    style={singleLineMenuRowStyle(activeSection === 'admin_panel')}
                  >
                    <span>سپر ایڈمن پینل ({removedHistory.length})</span>
                    {activeSection === 'admin_panel' && (
                      <span style={{ fontSize: '11px' }}>فعال</span>
                    )}
                  </button>

                  <div
                    style={{ height: '1px', background: 'rgba(255, 215, 0, 0.18)' }}
                  />
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowAddMemberForm((prev) => !prev);
                  setIsNavMenuOpen(false);
                }}
                style={singleLineMenuRowStyle(showAddMemberForm, '#22c55e')}
              >
                <span>
                  {showAddMemberForm ? 'ایڈ ممبر فارم بند کریں' : 'ایڈ ممبر'}
                </span>
                {showAddMemberForm && (
                  <span style={{ fontSize: '11px', color: '#4ade80' }}>کھلا</span>
                )}
              </button>

              <div style={{ height: '1px', background: 'rgba(255, 215, 0, 0.18)' }} />

              <button
                type="button"
                onClick={() => {
                  setShowAddNotificationForm((prev) => !prev);
                  setIsNavMenuOpen(false);
                }}
                style={singleLineMenuRowStyle(showAddNotificationForm, '#38bdf8')}
              >
                <span>
                  {showAddNotificationForm
                    ? 'ایڈ نوٹیفیکیشن فارم بند کریں'
                    : 'ایڈ نوٹیفیکیشن'}
                </span>
                {showAddNotificationForm && (
                  <span style={{ fontSize: '11px', color: '#7dd3fc' }}>کھلا</span>
                )}
              </button>
            </>
          )}
        </div>
      )}

      {statusMessage && (
        <div
          style={{
            maxWidth: '900px',
            margin: '14px auto',
            padding: '10px 16px',
            background: '#fef9c3',
            border: '1px solid #eab308',
            borderRadius: '8px',
            color: '#713f12',
            fontWeight: 'bold',
            textAlign: 'center'
          }}
        >
          {statusMessage}
        </div>
      )}

      {hasAnyRoleAccess && showAddNotificationForm && (
        <section
          style={{
            maxWidth: '900px',
            margin: '18px auto',
            padding: '20px',
            background: '#ffffff',
            borderRadius: '14px',
            border: '2px solid #050505',
            boxShadow: '0 4px 14px rgba(0,0,0,0.08)'
          }}
        >
          <h2 style={{ marginTop: 0, color: '#050505' }}>
            نیا نوٹیفیکیشن شامل کریں
          </h2>
          <form
            onSubmit={handleSaveNotification}
            style={{ display: 'grid', gap: '12px' }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '6px',
                  fontWeight: 'bold',
                  color: '#0d1b38'
                }}
              >
                نوٹیفیکیشن پیغام (جتنا مرضی بڑا جملہ لکھیں) *:
              </label>
              <textarea
                rows={2}
                value={notifTextInput}
                onChange={(e) => setNotifTextInput(e.target.value)}
                placeholder="یہاں نوٹیفیکیشن لکھیں جو اوپر بلیک پٹی میں چلے گا..."
                required
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontFamily: URDU_FONT_FAMILY,
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '6px',
                  fontWeight: 'bold',
                  color: '#0d1b38'
                }}
              >
                نوٹیفیکیشن اینڈنگ ٹائم (اختیاری — اگر منتخب نہ کریں تو 3 دن / 72 گھنٹے بعد خود ختم ہو جائے گا):
              </label>
              <input
                type="datetime-local"
                value={notifEndDateTimeInput}
                onChange={(e) => setNotifEndDateTimeInput(e.target.value)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  maxWidth: '300px',
                  width: '100%',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowAddNotificationForm(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                منسوخ
              </button>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  padding: '8px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#050505',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                {isSaving ? 'محفوظ ہو رہا ہے...' : 'نوٹیفیکیشن چلائیں'}
              </button>
            </div>
          </form>

          {activeNotifications.length > 0 && (
            <div style={{ marginTop: '18px', borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '8px', color: '#0d1b38' }}>
                فعال نوٹیفیکیشنز ({activeNotifications.length}):
              </div>
              <div style={{ display: 'grid', gap: '8px' }}>
                {activeNotifications.map((item) => {
                  const canDeleteThis =
                    isSuperAdmin ||
                    String(item.createdByEmail || '').trim().toLowerCase() === userEmail;
                  return (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        background: '#f8fafc',
                        border: '1px solid #cbd5e1'
                      }}
                    >
                      <div style={{ flex: 1, minWidth: '200px' }}>
                        <div style={{ fontWeight: 'bold', color: '#050505' }}>
                          {item.text}
                        </div>
                        <div style={{ fontSize: '11px', color: '#475569' }}>
                          ایڈ از: {item.createdBy} | ختم ہونے کا وقت: {item.expiresAt}
                        </div>
                      </div>
                      {canDeleteThis && (
                        <button
                          type="button"
                          onClick={() => handleDeleteNotification(item)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#dc2626',
                            color: '#ffffff',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          نوٹیفیکیشن ختم کریں
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {hasAnyRoleAccess && showAddMemberForm && (
        <section
          style={{
            maxWidth: '900px',
            margin: '18px auto',
            padding: '20px',
            background: '#ffffff',
            borderRadius: '14px',
            boxShadow: '0 4px 14px rgba(0,0,0,0.08)'
          }}
        >
          <h2 style={{ marginTop: 0, color: '#0d1b38' }}>نیا ممبر شامل کریں</h2>
          <form
            onSubmit={handleAddMember}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px'
            }}
          >
            <input
              type="text"
              placeholder="مکمل نام *"
              value={memberForm.name}
              onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
              required
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="ولدیت"
              value={memberForm.fatherName}
              onChange={(e) => setMemberForm({ ...memberForm, fatherName: e.target.value })}
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="شعبہ"
              value={memberForm.profession}
              onChange={(e) => setMemberForm({ ...memberForm, profession: e.target.value })}
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="تعلیم"
              value={memberForm.education}
              onChange={(e) => setMemberForm({ ...memberForm, education: e.target.value })}
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="عمر"
              value={memberForm.age}
              onChange={(e) => setMemberForm({ ...memberForm, age: e.target.value })}
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="واٹس ایپ / فون نمبر (مثلاً 03001234567)"
              value={memberForm.phone}
              onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <select
              value={memberForm.bloodGroup}
              onChange={(e) => setMemberForm({ ...memberForm, bloodGroup: e.target.value })}
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            >
              {BLOOD_GROUP_OPTIONS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg === '---' ? '--- (بلڈ گروپ معلوم نہیں)' : bg}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="خاندان نمبر"
              value={memberForm.familyNumber}
              onChange={(e) =>
                setMemberForm({ ...memberForm, familyNumber: e.target.value })
              }
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
                تصویر منتخب کریں:
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={onSelectFile}
              />
            </div>

            {imgSrc && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center' }}>
                <ReactCrop
                  crop={crop}
                  onChange={(_, percentCrop) => setCrop(percentCrop)}
                  onComplete={(c) => setCompletedCrop(c)}
                  aspect={1}
                >
                  <img
                    ref={imgRef}
                    src={imgSrc}
                    alt="Crop preview"
                    onLoad={onImageLoad}
                    style={{ maxHeight: '300px' }}
                  />
                </ReactCrop>
                <div
                  style={{
                    marginTop: '10px',
                    display: 'flex',
                    gap: '8px',
                    justifyContent: 'center'
                  }}
                >
                  <button
                    type="button"
                    onClick={handleCrop}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#0d1b38',
                      color: '#ffd700',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    تصویر کراپ کریں
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelCrop}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    منسوخ
                  </button>
                </div>
              </div>
            )}

            <div style={{ gridColumn: '1 / -1', textAlign: 'left' }}>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  padding: '10px 22px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#0d1b38',
                  color: '#ffd700',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                {isSaving ? 'محفوظ ہو رہا ہے...' : 'ممبر محفوظ کریں'}
              </button>
            </div>
          </form>
        </section>
      )}

      <main style={{ maxWidth: '1200px', margin: '20px auto', padding: '0 16px' }}>
        {activeSection === 'member_view' && (
          <>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '20px',
                background: '#ffffff',
                padding: '12px',
                borderRadius: '10px'
              }}
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="نام، ولدیت، شعبہ، تعلیم، کوڈ، فون یا خاندان نمبر سے تلاش کریں..."
                style={{
                  flex: 1,
                  minWidth: '220px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1'
                }}
              />
              {uniqueFamilies.length > 0 && (
                <select
                  value={familyFilter}
                  onChange={(e) => setFamilyFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1'
                  }}
                >
                  <option value="ALL">تمام خاندان</option>
                  {uniqueFamilies.map((fam) => (
                    <option key={fam} value={fam}>
                      خاندان: {fam}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {hasAnyRoleAccess && previewCard.name && (
              <div
                style={{
                  marginBottom: '24px',
                  padding: '16px',
                  background: '#ffffff',
                  borderRadius: '12px',
                  textAlign: 'center'
                }}
              >
                <div id="mughal-card">
                  {renderProfileCard({
                    idKey: 'preview-card',
                    theme: previewCard.cardTheme || 'blue',
                    titleLabel: 'تفصیل',
                    codeText: previewCard.code,
                    photo: croppedImage,
                    name: previewCard.name,
                    fatherName: previewCard.fatherName,
                    profession: previewCard.profession,
                    education: previewCard.education,
                    age: previewCard.age,
                    phone: previewCard.phone,
                    bloodGroup: previewCard.bloodGroup,
                    familyNumber: previewCard.familyNumber,
                    addedBy: previewCard.addedBy || 'سپر ایڈمن'
                  })}
                </div>
                <button
                  type="button"
                  onClick={downloadCard}
                  style={{
                    marginTop: '12px',
                    padding: '8px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#0d1b38',
                    color: '#ffd700',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  کارڈ ڈاؤن لوڈ کریں (PNG)
                </button>
              </div>
            )}

            {visibleMembers.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px',
                  background: '#ffffff',
                  borderRadius: '12px',
                  color: '#64748b'
                }}
              >
                کوئی ممبر ریکارڈ نہیں ملا۔
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: '20px'
                }}
              >
                {visibleMembers.map((m) => {
                  if (m._sourceType === 'leader') {
                    const lObj = m._leaderObj || m;
                    return renderProfileCard({
                      idKey: lObj.id,
                      theme: 'gold',
                      titleLabel: 'لیڈر کوڈ',
                      codeText: lObj.leaderCode || `L-${lObj.leaderNumber || ''}`,
                      photo: lObj.photo,
                      name: lObj.name,
                      fatherName: lObj.fatherName,
                      designation: lObj.designation,
                      remarks: lObj.remarks,
                      profession: lObj.profession,
                      education: lObj.education,
                      age: lObj.age,
                      phone: lObj.phone,
                      bloodGroup: lObj.bloodGroup,
                      roleType: 'leader',
                      showFamilyField: false,
                      extraFooter: lObj.email ? `ای میل: ${lObj.email}` : null,
                      showAdminControls: isSuperAdmin,
                      onViewCard: () => selectMemberForCard(m),
                      onStartInlineEdit: () => startInlineEditLeader(lObj),
                      onConfirmInlineDelete: () => handleRemoveLeader(lObj)
                    });
                  }

                  const num = extractMemberNum(m);
                  const displayCode = num ? formatMemberCode(num) : m.code || formatMemberCode(1);

                  return renderProfileCard({
                    idKey: m.id,
                    theme: 'blue',
                    titleLabel: ' ممبر کوڈ',
                    codeText: displayCode,
                    photo: m.photo,
                    name: m.name,
                    fatherName: m.fatherName,
                    profession: m.profession,
                    education: m.education,
                    age: m.age,
                    phone: m.phone,
                    bloodGroup: m.bloodGroup,
                    familyNumber: m.familyNumber,
                    addedBy: m.addedBy || 'سپر ایڈمن',
                    roleType: 'member',
                    showAdminControls: hasAnyRoleAccess,
                    onViewCard: () => selectMemberForCard(m),
                    onStartInlineEdit: () => startInlineEditMember(m),
                    onConfirmInlineDelete: () => confirmRemoveMember(m)
                  });
                })}
              </div>
            )}
          </>
        )}

        {activeSection === 'blood_group_view' && (
          <div style={{ display: 'grid', gap: '20px' }}>
            <div
              style={{
                background: '#ffffff',
                padding: '18px',
                borderRadius: '12px',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: '#0d1b38' }}>
                  بلڈ گروپ ڈیٹیلز ({bloodFilteredMembers.length})
                </h2>
                <small style={{ color: '#64748b' }}>
                  مطلوبہ بلڈ گروپ منتخب کر کے متعلقہ ممبران دیکھیں
                </small>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontWeight: 'bold', color: '#0d1b38' }}>
                  بلڈ گروپ فلٹر:
                </label>
                <select
                  value={selectedBloodGroupFilter}
                  onChange={(e) => setSelectedBloodGroupFilter(e.target.value)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: '2px solid #0d1b38',
                    fontWeight: 'bold',
                    background: '#ffffff',
                    color: '#0d1b38'
                  }}
                >
                  <option value="ALL">تمام بلڈ گروپس ({combinedMembersWithLeaders.length})</option>
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg === '---' ? '--- (نامعلوم)' : bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {bloodFilteredMembers.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px',
                  background: '#ffffff',
                  borderRadius: '12px',
                  color: '#64748b'
                }}
              >
                اس بلڈ گروپ کا کوئی ممبر نہیں ملا۔
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: '20px'
                }}
              >
                {bloodFilteredMembers.map((m) => {
                  if (m._sourceType === 'leader') {
                    const lObj = m._leaderObj || m;
                    return renderProfileCard({
                      idKey: lObj.id,
                      theme: 'gold',
                      titleLabel: 'لیڈر کوڈ',
                      codeText: lObj.leaderCode || `L-${lObj.leaderNumber || ''}`,
                      photo: lObj.photo,
                      name: lObj.name,
                      fatherName: lObj.fatherName,
                      designation: lObj.designation,
                      remarks: lObj.remarks,
                      profession: lObj.profession,
                      education: lObj.education,
                      age: lObj.age,
                      phone: lObj.phone,
                      bloodGroup: lObj.bloodGroup,
                      roleType: 'leader',
                      showFamilyField: false,
                      extraFooter: lObj.email ? `ای میل: ${lObj.email}` : null,
                      showAdminControls: isSuperAdmin,
                      onViewCard: () => selectMemberForCard(m),
                      onStartInlineEdit: () => startInlineEditLeader(lObj),
                      onConfirmInlineDelete: () => handleRemoveLeader(lObj)
                    });
                  }

                  const num = extractMemberNum(m);
                  const displayCode = num
                    ? formatMemberCode(num)
                    : m.code || formatMemberCode(1);
                  return renderProfileCard({
                    idKey: m.id,
                    theme: 'blue',
                    titleLabel: 'شناخت',
                    codeText: displayCode,
                    photo: m.photo,
                    name: m.name,
                    fatherName: m.fatherName,
                    profession: m.profession,
                    education: m.education,
                    age: m.age,
                    phone: m.phone,
                    bloodGroup: m.bloodGroup,
                    familyNumber: m.familyNumber,
                    addedBy: m.addedBy || 'سپر ایڈمن',
                    roleType: 'member',
                    showAdminControls: hasAnyRoleAccess,
                    onViewCard: () => selectMemberForCard(m),
                    onStartInlineEdit: () => startInlineEditMember(m),
                    onConfirmInlineDelete: () => confirmRemoveMember(m)
                  });
                })}
              </div>
            )}
          </div>
        )}

        {activeSection === 'leaders_public_view' && (
          <div style={{ background: '#ffffff', padding: '18px', borderRadius: '12px' }}>
            <h2 style={{ marginTop: 0, color: '#0d1b38' }}>
              لیڈرز ({leaders.length})
            </h2>
            {leaders.length === 0 ? (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>
                ابھی کوئی لیڈر شامل نہیں کیا گیا۔
              </p>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: '18px'
                }}
              >
                {leaders.map((l) =>
                  renderProfileCard({
                    idKey: l.id,
                    theme: 'gold',
                    titleLabel: 'لیڈر کوڈ',
                    codeText: l.leaderCode || `L-${l.leaderNumber || ''}`,
                    photo: l.photo,
                    name: l.name,
                    fatherName: l.fatherName,
                    designation: l.designation,
                    remarks: l.remarks,
                    profession: l.profession,
                    education: l.education,
                    age: l.age,
                    phone: l.phone,
                    bloodGroup: l.bloodGroup,
                    roleType: 'leader',
                    showFamilyField: false,
                    extraFooter: l.email ? `ای میل: ${l.email}` : null,
                    showAdminControls: isSuperAdmin,
                    onStartInlineEdit: () => startInlineEditLeader(l),
                    onConfirmInlineDelete: () => handleRemoveLeader(l)
                  })
                )}
              </div>
            )}
          </div>
        )}

        {activeSection === 'funds_view' && (
          <div style={{ display: 'grid', gap: '20px' }}>
            <div style={{ background: '#ffffff', padding: '20px', borderRadius: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '16px'
                }}
              >
                <h2 style={{ margin: 0, color: '#0d1b38' }}>فنڈز ڈیٹیل اور خلاصہ</h2>

                {hasAnyRoleAccess && (
                  <button
                    type="button"
                    onClick={() => setShowConsumeForm((prev) => !prev)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#ea580c',
                      color: '#ffffff',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    {showConsumeForm ? 'کنزیوم فارم بند کریں' : 'کنزیوم فنڈ'}
                  </button>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '12px'
                }}
              >
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '10px',
                    background: '#0d1b38',
                    color: '#ffffff',
                    border: '2px solid #ffd700'
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                    باقی بچا ہوا ٹوٹل فنڈ
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#ffd700' }}>
                    Rs. {remainingFunds.toLocaleString()}
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px',
                    borderRadius: '10px',
                    background: '#f0fdf4',
                    color: '#14532d',
                    border: '1px solid #86efac'
                  }}
                >
                  <div style={{ fontSize: '12px' }}>کل جمع شدہ فنڈ</div>
                  <div style={{ fontSize: '18px', fontWeight: 'bold' }}>
                    Rs. {totalCollectedFunds.toLocaleString()}
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px',
                    borderRadius: '10px',
                    background: '#fff7ed',
                    color: '#7c2d12',
                    border: '1px solid #fdba74'
                  }}
                >
                  <div style={{ fontSize: '12px' }}>کل استعمال شدہ (کنزیوم) فنڈ</div>
                  <div style={{ fontSize: '18px', fontWeight: 'bold' }}>
                    Rs. {totalConsumedFunds.toLocaleString()}
                  </div>
                </div>
              </div>

              {hasAnyRoleAccess && showConsumeForm && (
                <form
                  onSubmit={handleSaveConsumedFund}
                  style={{
                    marginTop: '16px',
                    padding: '16px',
                    borderRadius: '12px',
                    background: '#fff7ed',
                    border: '1px solid #fb923c',
                    display: 'grid',
                    gap: '10px'
                  }}
                >
                  <div style={{ fontWeight: 'bold', color: '#9a3412' }}>
                    استعمال شدہ (کنزیوم) فنڈ درج کریں
                  </div>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={consumeAmountInput}
                    onChange={(e) => setConsumeAmountInput(e.target.value)}
                    placeholder="استعمال شدہ رقم (Rs.) *"
                    required
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff'
                    }}
                  />
                  <textarea
                    rows={2}
                    value={consumeDetailInput}
                    onChange={(e) => setConsumeDetailInput(e.target.value)}
                    placeholder="تفصیل لکھیں کہ یہ فنڈ کس کام پر استعمال کیا گیا ہے *"
                    required
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      fontFamily: URDU_FONT_FAMILY
                    }}
                  />
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => setShowConsumeForm(false)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        background: '#ffffff',
                        cursor: 'pointer'
                      }}
                    >
                      منسوخ
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      style={{
                        padding: '7px 18px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#ea580c',
                        color: '#ffffff',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                      }}
                    >
                      {isSaving ? 'محفوظ ہو رہا ہے...' : 'کنزیوم فنڈ ایڈ کریں'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div style={{ background: '#ffffff', padding: '20px', borderRadius: '14px' }}>
              <h3 style={{ marginTop: 0, color: '#0d1b38' }}>
                جمع شدہ فنڈز کی تفصیل ({sortedFunds.length})
              </h3>
              {sortedFunds.length === 0 ? (
                <p style={{ color: '#64748b', textAlign: 'center', padding: '16px' }}>
                  ابھی کوئی فنڈ ریکارڈ شامل نہیں کیا گیا۔
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {sortedFunds.map((f, idx) => {
                    const matchedPerson =
                      f.personRole === 'leader'
                        ? leaders.find((l) => String(l.id) === String(f.personId))
                        : members.find((m) => String(m.id) === String(f.personId));
                    const avatarPhoto = f.personPhoto || matchedPerson?.photo || null;

                    return (
                      <div
                        key={f.id || idx}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '12px 16px',
                          borderRadius: '10px',
                          background: idx === 0 ? '#f0fdf4' : '#f8fafc',
                          border: idx === 0 ? '2px solid #22c55e' : '1px solid #e2e8f0'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          {renderPersonAvatar({
                            photo: avatarPhoto,
                            name: f.personName,
                            size: 46,
                            borderColor: idx === 0 ? '#16a34a' : '#0d1b38'
                          })}
                          <div>
                            <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#0d1b38' }}>
                              {f.personName}{' '}
                              {f.personCode && (
                                <span style={{ color: '#475569', fontSize: '13px' }}>
                                  ({f.personCode})
                                </span>
                              )}
                              {idx === 0 && (
                                <span
                                  style={{
                                    marginRight: '8px',
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    background: '#16a34a',
                                    color: '#ffffff',
                                    fontSize: '11px'
                                  }}
                                >
                                  تازہ ترین
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
                              تاریخ و وقت: <strong>{f.createdAt}</strong>
                              {f.remark ? ` | تفصیل: ${f.remark}` : ''}
                              {hasAnyRoleAccess && f.recordedBy
                                ? ` | درج از: ${f.recordedBy}`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span
                            style={{
                              padding: '6px 14px',
                              borderRadius: '8px',
                              background: '#0d1b38',
                              color: '#ffd700',
                              fontWeight: 'bold',
                              fontSize: '15px'
                            }}
                          >
                            Rs. {Number(f.amount || 0).toLocaleString()}
                          </span>

                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteFundEntry(f.id)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                border: 'none',
                                background: '#ef4444',
                                color: '#ffffff',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                fontSize: '12px'
                              }}
                            >
                              ختم
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={{ background: '#ffffff', padding: '20px', borderRadius: '14px' }}>
              <h3 style={{ marginTop: 0, color: '#9a3412' }}>
                استعمال شدہ (کنزیوم) فنڈز کی تفصیل ({sortedConsumedFunds.length})
              </h3>
              {sortedConsumedFunds.length === 0 ? (
                <p style={{ color: '#64748b', textAlign: 'center', padding: '16px' }}>
                  ابھی کوئی فنڈ استعمال نہیں کیا گیا۔
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {sortedConsumedFunds.map((c, idx) => (
                    <div
                      key={c.id || idx}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        background: idx === 0 ? '#fff7ed' : '#f8fafc',
                        border: idx === 0 ? '2px solid #fb923c' : '1px solid #e2e8f0'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#7c2d12' }}>
                          {c.detail}
                          {idx === 0 && (
                            <span
                              style={{
                                marginRight: '8px',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                background: '#ea580c',
                                color: '#ffffff',
                                fontSize: '11px'
                              }}
                            >
                              تازہ ترین
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
                          تاریخ و وقت: <strong>{c.createdAt}</strong>
                          {c.consumedBy ? ` | استعمال از: ${c.consumedBy}` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span
                          style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            background: '#7c2d12',
                            color: '#ffedd5',
                            fontWeight: 'bold',
                            fontSize: '15px'
                          }}
                        >
                          - Rs. {Number(c.amount || 0).toLocaleString()}
                        </span>

                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteConsumedFundEntry(c.id)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#ef4444',
                              color: '#ffffff',
                              fontWeight: 'bold',
                              cursor: 'pointer',
                              fontSize: '12px'
                            }}
                          >
                            ختم
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'leader_view' && (isLeader || isSuperAdmin) && (
          <div style={{ display: 'grid', gap: '20px' }}>
            <div style={{ background: '#ffffff', padding: '18px', borderRadius: '12px' }}>
              <h2 style={{ marginTop: 0 }}>لیڈرز کی فہرست ({leaders.length})</h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: '18px'
                }}
              >
                {leaders.map((l) =>
                  renderProfileCard({
                    idKey: l.id,
                    theme: 'gold',
                    titleLabel: 'لیڈر کوڈ',
                    codeText: l.leaderCode || `L-${l.leaderNumber || ''}`,
                    photo: l.photo,
                    name: l.name,
                    fatherName: l.fatherName,
                    designation: l.designation,
                    remarks: l.remarks,
                    profession: l.profession,
                    education: l.education,
                    age: l.age,
                    phone: l.phone,
                    bloodGroup: l.bloodGroup,
                    roleType: 'leader',
                    showFamilyField: false,
                    extraFooter: [
                      l.email ? `ای میل: ${l.email}` : null,
                      l.canCreateLeaders ? 'پرمیشن: لیڈر بنا سکتا ہے' : null
                    ]
                      .filter(Boolean)
                      .join(' | '),
                    showAdminControls: isSuperAdmin,
                    onStartInlineEdit: () => startInlineEditLeader(l),
                    onConfirmInlineDelete: () => handleRemoveLeader(l)
                  })
                )}
              </div>
            </div>

            {canCreateLeaders && (
              <div style={{ background: '#ffffff', padding: '18px', borderRadius: '12px' }}>
                <h2 style={{ marginTop: 0 }}>
                  نیا لیڈر بنائیں ({registeredUsers.length})
                </h2>
                {registeredUsers.length === 0 ? (
                  <p style={{ color: '#64748b' }}>ابھی کوئی یوزر لاگ ان نہیں ہوا۔</p>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {registeredUsers.map((u) => {
                      const alreadyLeader = leaders.some(
                        (l) => String(l.email || '').trim().toLowerCase() === u.email
                      );
                      return (
                        <div
                          key={u.id || u.email}
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '10px 14px',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px'
                          }}
                        >
                          <div>
                            <strong>{u.displayName}</strong> — <span>{u.email}</span>
                          </div>
                          {alreadyLeader ? (
                            <span style={{ color: '#16a34a', fontWeight: 'bold' }}>
                              ✓ پہلے سے لیڈر ہے
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMakeLeaderFromGmail(u)}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: 'none',
                                background: '#0d1b38',
                                color: '#ffd700',
                                fontWeight: 'bold',
                                cursor: 'pointer'
                              }}
                            >
                              لیڈر بنائیں
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeSection === 'admin_panel' && isSuperAdmin && (
          <div style={{ display: 'grid', gap: '24px' }}>
            <div style={{ background: '#ffffff', padding: '18px', borderRadius: '12px' }}>
              <h2 style={{ marginTop: 0 }}>موجودہ لیڈرز ({leaders.length})</h2>
              {leaders.length === 0 ? (
                <p style={{ color: '#64748b' }}>ابھی کوئی لیڈر موجود نہیں ہے۔</p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {leaders.map((leader) => (
                    <div
                      key={leader.id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 14px',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px'
                      }}
                    >
                      <div>
                        <strong>{leader.name}</strong> ({leader.leaderCode}) —{' '}
                        <span>{leader.email}</span>
                        {leader.canCreateLeaders && (
                          <span
                            style={{
                              marginRight: '8px',
                              color: '#15803d',
                              fontWeight: 'bold',
                              fontSize: '12px'
                            }}
                          >
                            (لیڈر بنانے کی اجازت فعال)
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleLeaderCreatePermission(leader)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            background: leader.canCreateLeaders ? '#f59e0b' : '#2563eb',
                            color: leader.canCreateLeaders ? '#0d1b38' : '#ffffff',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }}
                        >
                          {leader.canCreateLeaders
                            ? 'لیڈر بنانے کی اجازت ختم کریں'
                            : 'لیڈر بنانے کی اجازت دیں'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveLeader(leader)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#ef4444',
                            color: '#ffffff',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }}
                        >
                          لیڈر سے ہٹائیں
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ background: '#ffffff', padding: '18px', borderRadius: '12px' }}>
              <h2 style={{ marginTop: 0 }}>لاگ ان شدہ گوگل یوزرز ({registeredUsers.length})</h2>
              {registeredUsers.length === 0 ? (
                <p style={{ color: '#64748b' }}>ابھی کوئی یوزر لاگ ان نہیں ہوا۔</p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {registeredUsers.map((u) => {
                    const alreadyLeader = leaders.some(
                      (l) => String(l.email || '').trim().toLowerCase() === u.email
                    );
                    return (
                      <div
                        key={u.id || u.email}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '10px 14px',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px'
                        }}
                      >
                        <div>
                          <strong>{u.displayName}</strong> — <span>{u.email}</span>
                        </div>
                        {alreadyLeader ? (
                          <span style={{ color: '#16a34a', fontWeight: 'bold' }}>
                            ✓ پہلے سے لیڈر ہے
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMakeLeaderFromGmail(u)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#0d1b38',
                              color: '#ffd700',
                              fontWeight: 'bold',
                              cursor: 'pointer'
                            }}
                          >
                            لیڈر بنائیں
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={{ background: '#ffffff', padding: '18px', borderRadius: '12px' }}>
              <h2 style={{ marginTop: 0 }}>ڈیلیٹ شدہ ممبران کی ہسٹری ({removedHistory.length})</h2>
              {removedHistory.length === 0 ? (
                <p style={{ color: '#64748b' }}>کوئی ڈیلیٹ شدہ ریکارڈ موجود نہیں۔</p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {removedHistory.map((item) => {
                    const itemWaUrl = formatWhatsAppLink(item.phone);
                    return (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '10px 14px',
                          border: '1px solid #fecdd3',
                          background: '#fff1f2',
                          borderRadius: '8px'
                        }}
                      >
                        <div>
                          <strong>{item.name}</strong> ({item.code}) — فون: {item.phone}
                          <div style={{ fontSize: '12px', color: '#475569' }}>
                            ڈیلیٹ کرنے والا: {item.removedBy} | وقت: {item.removedAt}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {itemWaUrl && (
                            <a
                              href={itemWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '6px 10px',
                                borderRadius: '6px',
                                background: '#25D366',
                                color: '#ffffff',
                                textDecoration: 'none',
                                fontWeight: 'bold',
                                fontSize: '12px'
                              }}
                            >
                              <WhatsAppIcon size={14} />
                              <span>واٹس ایپ</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRestoreMember(item)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#16a34a',
                              color: '#ffffff',
                              fontWeight: 'bold',
                              cursor: 'pointer'
                            }}
                          >
                            بحال کریں
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePermanentDelete(item)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#dc2626',
                              color: '#ffffff',
                              fontWeight: 'bold',
                              cursor: 'pointer'
                            }}
                          >
                            ہمیشہ کے لیے ختم
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: '26px',
          background: '#050505',
          color: '#ffffff',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          display: 'flex',
          alignItems: 'center',
          fontFamily: URDU_FONT_FAMILY,
          zIndex: 999
        }}
      >
        <div
          style={{
            display: 'inline-block',
            fontSize: '12px',
            color: '#ffffff',
            animation: 'mcTickerScroll 16s linear infinite'
          }}
        >
          {FOOTER_TICKER_TEXT}
        </div>
      </footer>
    </div>
  );
}
