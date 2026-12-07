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
  runTransaction
} from 'firebase/firestore';
import app, { db, auth } from './firebase';

const isFirebaseConfigured = Boolean(app && db);

const URDU_FONT_FAMILY =
  "'Noto Nastaliq Urdu', 'Gulzar', 'Jameel Noori Nastaleeq', Tahoma, sans-serif";

const SUPER_ADMIN_EMAILS = ['sohailasgharwd@gmail.com'];
const FALLBACK_SUPER_ADMIN_PASS = 's3444124649';

const LOCAL_MEMBERS_KEY = 'mn_bhikhi_cloud_fallback_members_v1';
const LOCAL_LEADERS_KEY = 'mn_bhikhi_cloud_fallback_leaders_v1';
const LOCAL_USERS_KEY = 'mn_bhikhi_cloud_fallback_users_v1';
const LOCAL_REMOVED_KEY = 'mn_bhikhi_cloud_fallback_removed_v1';
const LOCAL_COUNTERS_KEY = 'mn_bhikhi_cloud_fallback_counters_v1';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('member_view');

  const [showPassFallback, setShowPassFallback] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [manualAdminMode, setManualAdminMode] = useState(false);

  const [members, setMembers] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [removedHistory, setRemovedHistory] = useState([]);
  const [counters, setCounters] = useState({
    lastMemberNum: 0,
    lastLeaderNum: 0
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [familyFilter, setFamilyFilter] = useState('ALL');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Edit modal & pending delete
  const [editingRecord, setEditingRecord] = useState(null);
  const [editPhoto, setEditPhoto] = useState(null);
  const [editImgSrc, setEditImgSrc] = useState('');
  const [editCrop, setEditCrop] = useState();
  const [editCompletedCrop, setEditCompletedCrop] = useState(null);
  const editImgRef = useRef(null);
  const editFileInputRef = useRef(null);

  const [pendingDeleteMember, setPendingDeleteMember] = useState(null);

  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: '',
    age: '',
    phone: '',
    bloodGroup: 'O+',
    familyNumber: ''
  });

  const [previewCard, setPreviewCard] = useState({
    name: '',
    age: '',
    phone: '',
    bloodGroup: 'O+',
    familyNumber: '',
    addedBy: '',
    code: 'MN-1',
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

  const userEmail = String(user?.email || '').trim().toLowerCase();
  const matchedLeader = leaders.find(
    (l) => String(l.email || '').trim().toLowerCase() === userEmail && userEmail !== ''
  );
  const isSuperAdmin =
    manualAdminMode || (userEmail !== '' && SUPER_ADMIN_EMAILS.includes(userEmail));
  const isLeader = Boolean(matchedLeader);
  const hasAnyRoleAccess = isSuperAdmin || isLeader;
  const roleMode = isSuperAdmin ? 'super_admin' : isLeader ? 'leader' : 'member';
  const currentAdderName =
    roleMode === 'leader' && matchedLeader
      ? String(matchedLeader.name || matchedLeader.leaderCode || 'لیڈر')
      : 'سپر ایڈمن';

  useEffect(() => {
    if (!hasAnyRoleAccess) {
      setActiveSection('member_view');
      setShowAddMemberForm(false);
      setEditingRecord(null);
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
        list.sort((a, b) => Number(a.memberNumber || 0) - Number(b.memberNumber || 0));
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
    localStorage.setItem(LOCAL_COUNTERS_KEY, JSON.stringify(counters));
  }, [counters]);

  async function handleGoogleLogin() {
    if (!auth) {
      notify('Firebase Auth دستیاب نہیں ہے۔');
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      setManualAdminMode(false);
      notify(`خوش آمدید ${result.user?.displayName || result.user?.email}!`);
    } catch (err) {
      notify(`گوگل لاگ ان میں مسئلہ: ${err.message}`);
    }
  }

  async function handleLogout() {
    setManualAdminMode(false);
    setActiveSection('member_view');
    setShowAddMemberForm(false);
    setEditingRecord(null);
    setEditImgSrc('');
    setEditPhoto(null);
    setPendingDeleteMember(null);
    if (auth && user) {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
    notify('آپ لاگ آؤٹ ہو چکے ہیں۔');
  }

  function handleFallbackAdminSubmit(e) {
    e.preventDefault();
    if (passInput === FALLBACK_SUPER_ADMIN_PASS) {
      setManualAdminMode(true);
      setPassInput('');
      setShowPassFallback(false);
      setActiveSection('admin_panel');
      notify('سپر ایڈمن موڈ فعال ہو گیا ہے۔');
    } else {
      notify('غلط پاسورڈ۔');
    }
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
      reader.addEventListener('load', () => setEditImgSrc(String(reader.result || '')));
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
    if (!editImgRef.current) return;
    const activeCrop = editCompletedCrop || editCrop;
    if (!activeCrop) return;

    setEditPhoto(cropImageToCompressedDataUrl(editImgRef.current, activeCrop));
    setEditImgSrc('');
    if (editFileInputRef.current) editFileInputRef.current.value = '';
    notify('ایڈٹ کے لیے نئی تصویر سیٹ ہو گئی ہے۔');
  }

  async function handleMakeLeaderFromGmail(targetUser) {
    if (!isSuperAdmin) return;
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
      let nextLeaderNum = Number(counters.lastLeaderNum || 0) + 1;
      const leaderId = `leader_${Date.now()}`;
      const cleanName = String(
        targetUser.displayName || cleanEmail.split('@')[0] || `Leader ${nextLeaderNum}`
      );
      const cleanPhoto =
        typeof targetUser.photoURL === 'string' && targetUser.photoURL.length > 0
          ? targetUser.photoURL
          : null;
      const createdLabel = String(new Date().toLocaleString('ur-PK'));

      if (isFirebaseConfigured) {
        await runTransaction(db, async (transaction) => {
          const metaRef = doc(db, 'meta', 'counters');
          const metaSnap = await transaction.get(metaRef);
          const currentNum = metaSnap.exists()
            ? Number(metaSnap.data()?.lastLeaderNum || 0)
            : 0;
          nextLeaderNum = currentNum + 1;

          const newLeaderObj = {
            leaderNumber: nextLeaderNum,
            leaderCode: `L-${nextLeaderNum}`,
            name: cleanName,
            email: cleanEmail,
            phone: '03XXXXXXXXX',
            age: 'درج نہیں',
            bloodGroup: 'O+',
            photo: cleanPhoto,
            createdAt: createdLabel
          };

          transaction.set(metaRef, { lastLeaderNum: nextLeaderNum }, { merge: true });
          transaction.set(doc(db, 'leaders', leaderId), newLeaderObj);
        });
      } else {
        const newLeaderObj = {
          id: leaderId,
          leaderNumber: nextLeaderNum,
          leaderCode: `L-${nextLeaderNum}`,
          name: cleanName,
          email: cleanEmail,
          phone: '03XXXXXXXXX',
          age: 'درج نہیں',
          bloodGroup: 'O+',
          photo: cleanPhoto,
          createdAt: createdLabel
        };
        setCounters((prev) => ({ ...prev, lastLeaderNum: nextLeaderNum }));
        setLeaders((prev) => [...prev, newLeaderObj]);
      }

      notify(`${cleanEmail} کو لیڈر (L-${nextLeaderNum}) بنا دیا گیا ہے۔`);
    } catch (err) {
      notify(`لیڈر بنانے میں مسئلہ: ${err.message}`);
    } finally {
      setIsSaving(false);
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

  function startEditMember(m) {
    setEditingRecord({
      kind: 'member',
      id: m.id,
      name: m.name || '',
      age: m.age || '',
      phone: m.phone || '',
      bloodGroup: m.bloodGroup || 'O+',
      familyNumber: m.familyNumber || ''
    });
    setEditPhoto(m.photo || null);
    setEditImgSrc('');
  }

  function startEditLeader(l) {
    if (!isSuperAdmin) return;
    setEditingRecord({
      kind: 'leader',
      id: l.id,
      name: l.name || '',
      age: l.age || '',
      phone: l.phone || '',
      bloodGroup: l.bloodGroup || 'O+',
      familyNumber: ''
    });
    setEditPhoto(l.photo || null);
    setEditImgSrc('');
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingRecord || !hasAnyRoleAccess) return;

    const cleanName = String(editingRecord.name || '').trim();
    if (!cleanName) {
      notify('نام خالی نہیں ہو سکتا۔');
      return;
    }

    const cleanAge = String(editingRecord.age || '').trim() || 'درج نہیں';
    const cleanPhone = String(editingRecord.phone || '').trim() || '03XXXXXXXXX';
    const cleanBlood = String(editingRecord.bloodGroup || '').trim() || 'O+';
    const cleanFamily = String(editingRecord.familyNumber || '').trim();
    const cleanPhoto =
      typeof editPhoto === 'string' && editPhoto.length > 0 ? editPhoto : null;

    setIsSaving(true);
    try {
      if (editingRecord.kind === 'leader') {
        if (!isSuperAdmin) return;
        const patch = {
          name: cleanName,
          age: cleanAge,
          phone: cleanPhone,
          bloodGroup: cleanBlood,
          photo: cleanPhoto
        };
        if (isFirebaseConfigured) {
          await setDoc(doc(db, 'leaders', editingRecord.id), patch, { merge: true });
        } else {
          setLeaders((prev) =>
            prev.map((l) => (l.id === editingRecord.id ? { ...l, ...patch } : l))
          );
        }
        notify(`لیڈر "${cleanName}" کی تفصیل اور تصویر اپڈیٹ ہو گئی۔`);
      } else {
        const patch = {
          name: cleanName,
          age: cleanAge,
          phone: cleanPhone,
          bloodGroup: cleanBlood,
          familyNumber: cleanFamily,
          photo: cleanPhoto
        };
        if (isFirebaseConfigured) {
          await setDoc(doc(db, 'members', editingRecord.id), patch, { merge: true });
        } else {
          setMembers((prev) =>
            prev.map((m) => (m.id === editingRecord.id ? { ...m, ...patch } : m))
          );
        }
        notify(`ممبر "${cleanName}" کی تفصیل اور تصویر اپڈیٹ ہو گئی۔`);
      }
      setEditingRecord(null);
      setEditImgSrc('');
      setEditPhoto(null);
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

      let nextMemberNum = Number(counters.lastMemberNum || 0) + 1;
      let finalCode = `MN-${nextMemberNum}`;

      const memberId = `member_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const cleanName = String(memberForm.name.trim());
      const cleanAge = String(memberForm.age.trim() || 'درج نہیں');
      const cleanPhone = String(memberForm.phone.trim() || '03XXXXXXXXX');
      const cleanBlood = String(memberForm.bloodGroup.trim() || 'O+');
      const cleanFamily = String(memberForm.familyNumber.trim() || '');
      const cleanPhoto =
        typeof croppedImage === 'string' && croppedImage.length > 0 ? croppedImage : null;
      const createdLabel = String(new Date().toLocaleString('ur-PK'));
      const createdMs = Number(Date.now());

      if (isFirebaseConfigured) {
        await runTransaction(db, async (transaction) => {
          const metaRef = doc(db, 'meta', 'counters');
          const metaSnap = await transaction.get(metaRef);
          const currentNum = metaSnap.exists()
            ? Number(metaSnap.data()?.lastMemberNum || 0)
            : 0;
          nextMemberNum = currentNum + 1;
          finalCode = `MN-${nextMemberNum}`;

          const newMemberDoc = {
            memberNumber: nextMemberNum,
            code: finalCode,
            leaderCode: addedByLeaderCode,
            name: cleanName,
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

          transaction.set(metaRef, { lastMemberNum: nextMemberNum }, { merge: true });
          transaction.set(doc(db, 'members', memberId), newMemberDoc);
        });
      } else {
        const newMemberDoc = {
          id: memberId,
          memberNumber: nextMemberNum,
          code: finalCode,
          leaderCode: addedByLeaderCode,
          name: cleanName,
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
        setCounters((prev) => ({ ...prev, lastMemberNum: nextMemberNum }));
        setMembers((prev) => [...prev, newMemberDoc]);
      }

      setPreviewCard({
        name: cleanName,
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
        age: '',
        phone: '',
        bloodGroup: 'O+',
        familyNumber: ''
      });
      setImgSrc('');
      setCompletedCrop(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      notify(`ممبر "${cleanName}" کوڈ ${finalCode} کے ساتھ محفوظ ہو گیا۔`);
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
      setPendingDeleteMember(null);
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
    setPreviewCard({
      name: m.name || '',
      age: m.age || '',
      phone: m.phone || '',
      bloodGroup: m.bloodGroup || 'O+',
      familyNumber: m.familyNumber || '',
      addedBy: m.addedBy || '',
      code: m.code || 'MN-1',
      cardTheme: 'blue'
    });
    setCroppedImage(m.photo || null);
  }

  const downloadCard = () => {
    const cardNode = document.getElementById('mughal-card');
    if (!cardNode) return;

    const width = 350;
    const height = 490;
    const scale = 2;

    const clone = cardNode.cloneNode(true);
    const wrapper = document.createElement('div');
    wrapper.appendChild(clone);

    const svgString = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml" style="transform: scale(${scale}); transform-origin: 0 0;">
            ${wrapper.innerHTML}
          </div>
        </foreignObject>
      </svg>
    `;

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const blobURL = URL.createObjectURL(svgBlob);

    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);

      const png = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = png;
      link.download = `${previewCard.code}_Mughal_Network.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobURL);
    };
    image.src = blobURL;
  };

  function renderProfileCard({
    idKey,
    theme = 'blue',
    titleLabel,
    codeText,
    photo,
    name,
    age,
    phone,
    bloodGroup,
    familyNumber,
    addedBy,
    extraFooter,
    onViewCard,
    onEdit,
    onAskDelete,
    showAdminControls = false
  }) {
    const isGold = theme === 'gold';

    return (
      <div
        key={idKey}
        style={{
          width: '100%',
          maxWidth: '305px',
          margin: '0 auto',
          padding: '16px',
          borderRadius: '14px',
          background: isGold
            ? 'linear-gradient(145deg, #7c5300, #c89116)'
            : 'linear-gradient(145deg, #162447, #1f4068)',
          color: '#fff',
          boxSizing: 'border-box',
          border: isGold ? '2px solid #ffe082' : '2px solid #d4af37',
          boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
          fontFamily: URDU_FONT_FAMILY,
          lineHeight: 2.0
        }}
      >
        <div
          style={{
            fontSize: '15px',
            fontWeight: 'bold',
            color: isGold ? '#fff8d6' : '#ffd700',
            textAlign: 'center'
          }}
        >
          مغل نیٹ ورک - بھکھی
        </div>
        <div
          style={{
            fontSize: '12px',
            textAlign: 'center',
            color: isGold ? '#fff3c4' : '#d9e2ec',
            marginBottom: '10px'
          }}
        >
          {titleLabel}: <strong>{codeText}</strong>
        </div>

        <div
          style={{
            width: '96px',
            height: '96px',
            margin: '0 auto 12px',
            borderRadius: '50%',
            overflow: 'hidden',
            border: isGold ? '3px solid #fff8d6' : '3px solid #ffd700',
            background: isGold ? '#4d3200' : '#0f1c36',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {photo ? (
            <img
              src={photo}
              alt={name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <span style={{ fontSize: '11px', color: '#eee' }}>تصویر نہیں</span>
          )}
        </div>

        <div style={{ textAlign: 'right', lineHeight: 2.0, fontSize: '14px' }}>
          <div><strong>نام:</strong> {name || '---'}</div>
          <div><strong>عمر:</strong> {age || '---'}</div>
          <div><strong>فون:</strong> {phone || '---'}</div>
          <div><strong>بلڈ گروپ:</strong> {bloodGroup || '---'}</div>
          {familyNumber && <div><strong>خاندان نمبر:</strong> {familyNumber}</div>}
          {addedBy && <div><strong>ایڈ کرنے والے:</strong> {addedBy}</div>}
        </div>

        {extraFooter && (
          <div style={{ marginTop: '8px', fontSize: '11px', opacity: 0.9, lineHeight: 1.8 }}>
            {extraFooter}
          </div>
        )}

        {showAdminControls && (
          <div
            style={{
              marginTop: '12px',
              display: 'flex',
              gap: '6px',
              justifyContent: 'center',
              flexWrap: 'wrap'
            }}
          >
            {onViewCard && (
              <button
                type="button"
                onClick={onViewCard}
                style={{
                  padding: '6px 10px',
                  background: '#ffffff',
                  color: '#162447',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '12px',
                  fontFamily: URDU_FONT_FAMILY
                }}
              >
                کارڈ دیکھیں
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                style={{
                  padding: '6px 10px',
                  background: '#ffd43b',
                  color: '#111',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '12px',
                  fontFamily: URDU_FONT_FAMILY
                }}
              >
                ایڈٹ
              </button>
            )}
            {onAskDelete && (
              <button
                type="button"
                onClick={onAskDelete}
                style={{
                  padding: '6px 10px',
                  background: '#e03131',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '12px',
                  fontFamily: URDU_FONT_FAMILY
                }}
              >
                ڈیلیٹ
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const filteredMembers = members.filter((m) => {
    if (activeSection === 'leader_view' && roleMode === 'leader' && matchedLeader) {
      if (m.leaderCode !== matchedLeader.leaderCode) return false;
    }

    if (activeSection === 'leader_view' && isSuperAdmin && familyFilter !== 'ALL') {
      if (familyFilter === 'UNASSIGNED') {
        if (m.familyNumber) return false;
      } else if (m.familyNumber !== familyFilter) {
        return false;
      }
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(m.name || '').toLowerCase().includes(q) ||
      String(m.code || '').toLowerCase().includes(q) ||
      String(m.phone || '').toLowerCase().includes(q) ||
      String(m.bloodGroup || '').toLowerCase().includes(q) ||
      String(m.familyNumber || '').toLowerCase().includes(q) ||
      String(m.addedBy || '').toLowerCase().includes(q)
    );
  });

  const uniqueFamilies = Array.from(
    new Set(members.map((m) => m.familyNumber).filter(Boolean))
  );

  const leadersInSection =
    roleMode === 'leader' && matchedLeader
      ? leaders.filter((l) => l.leaderCode === matchedLeader.leaderCode)
      : leaders;

  const directOrAdminMembers = filteredMembers.filter((m) => !m.leaderCode);

  if (authLoading) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: '40px',
          fontFamily: URDU_FONT_FAMILY,
          lineHeight: 2.1,
          direction: 'rtl'
        }}
      >
        لوڈ ہو رہا ہے...
      </div>
    );
  }

  if (!user && !manualAdminMode) {
    return (
      <div
        style={{
          maxWidth: '460px',
          width: 'calc(100% - 24px)',
          margin: '32px auto',
          padding: '24px',
          borderRadius: '14px',
          border: '1px solid #cbd5e1',
          background: '#f8fafc',
          boxSizing: 'border-box',
          fontFamily: URDU_FONT_FAMILY,
          lineHeight: 2.1,
          direction: 'rtl',
          textAlign: 'center'
        }}
      >
        <h2 style={{ marginTop: 0, color: '#162447', fontSize: '23px', lineHeight: 2.0 }}>
          مغل نیٹ ورک - بھکھی
        </h2>
        <p style={{ fontSize: '13px', color: '#475569', marginBottom: '18px', lineHeight: 2.0 }}>
          ایپ دیکھنے کے لیے گوگل اکاؤنٹ سے لاگ ان کریں۔
        </p>

        {statusMessage && (
          <div style={{ padding: '10px', background: '#fff3cd', borderRadius: '6px', marginBottom: '14px', fontSize: '13px' }}>
            {statusMessage}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          style={{
            width: '100%',
            padding: '12px',
            background: '#1e3c72',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '15px',
            fontFamily: URDU_FONT_FAMILY,
            lineHeight: 1.9
          }}
        >
          گوگل کے ذریعے لاگ ان کریں
        </button>

        <div style={{ marginTop: '14px' }}>
          <button
            type="button"
            onClick={() => setShowPassFallback((p) => !p)}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              fontSize: '12px',
              cursor: 'pointer',
              textDecoration: 'underline',
              fontFamily: URDU_FONT_FAMILY
            }}
          >
            سپر ایڈمن پاسورڈ لاگ ان
          </button>
        </div>

        {showPassFallback && (
          <form onSubmit={handleFallbackAdminSubmit} style={{ marginTop: '10px', display: 'grid', gap: '8px' }}>
            <input
              type="password"
              placeholder="پاسورڈ درج کریں"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', fontFamily: URDU_FONT_FAMILY }}
            />
            <button
              type="submit"
              style={{ padding: '9px', background: '#aa771c', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontFamily: URDU_FONT_FAMILY }}
            >
              ایڈمن لاگ ان
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        padding: '14px',
        maxWidth: '1060px',
        margin: 'auto',
        boxSizing: 'border-box',
        fontFamily: URDU_FONT_FAMILY,
        lineHeight: 2.1,
        direction: 'rtl'
      }}
    >
      {/* ٹاپ ہیڈر */}
      <div
        style={{
          padding: '18px',
          borderRadius: '14px',
          background: 'linear-gradient(135deg, #162447, #1f4068)',
          color: '#fff',
          marginBottom: '14px',
          boxShadow: '0 6px 18px rgba(0,0,0,0.12)'
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '14px'
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '23px', color: '#ffd700', lineHeight: 2.0 }}>
              مغل نیٹ ورک - بھکھی
            </h1>
            <small style={{ color: '#e2e8f0', lineHeight: 1.9 }}>
              {userEmail ? `جی میل: ${userEmail}` : 'سپر ایڈمن سیشن'}
              {isSuperAdmin ? ' (سپر ایڈمن)' : isLeader ? ` (لیڈر ${matchedLeader.leaderCode})` : ''}
            </small>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: '8px 14px',
              background: '#dc3545',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontFamily: URDU_FONT_FAMILY
            }}
          >
            لاگ آؤٹ
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            onClick={() => {
              setActiveSection('member_view');
              setShowAddMemberForm(false);
            }}
            style={{
              flex: '1 1 180px',
              padding: '11px 16px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '15px',
              fontFamily: URDU_FONT_FAMILY,
              lineHeight: 1.9,
              background: activeSection === 'member_view' ? '#ffd700' : 'rgba(255,255,255,0.15)',
              color: activeSection === 'member_view' ? '#162447' : '#fff'
            }}
          >
            مغل نیٹ ورک - بھکھی
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => {
                setActiveSection('admin_panel');
                setShowAddMemberForm(false);
              }}
              style={{
                flex: '1 1 180px',
                padding: '11px 16px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '15px',
                fontFamily: URDU_FONT_FAMILY,
                lineHeight: 1.9,
                background: activeSection === 'admin_panel' ? '#ffd700' : 'rgba(255,255,255,0.15)',
                color: activeSection === 'admin_panel' ? '#162447' : '#fff'
              }}
            >
              ایڈمن پینل {removedHistory.length > 0 ? `(${removedHistory.length})` : ''}
            </button>
          )}

          {hasAnyRoleAccess && (
            <button
              type="button"
              onClick={() => setActiveSection('leader_view')}
              style={{
                flex: '1 1 180px',
                padding: '11px 16px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '15px',
                fontFamily: URDU_FONT_FAMILY,
                lineHeight: 1.9,
                background: activeSection === 'leader_view' ? '#ffd700' : 'rgba(255,255,255,0.15)',
                color: activeSection === 'leader_view' ? '#162447' : '#fff'
              }}
            >
              لیڈرز سیکشن
            </button>
          )}
        </div>
      </div>

      {/* سپر ایڈمن نوٹیفکیشن */}
      {isSuperAdmin && removedHistory.length > 0 && (
        <div
          style={{
            padding: '12px 16px',
            marginBottom: '14px',
            borderRadius: '10px',
            background: '#fff4e6',
            border: '1px solid #ffa94d',
            color: '#7c2d12',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <div style={{ fontSize: '14px', fontWeight: 'bold' }}>
            نوٹیفکیشن: {removedHistory.length} ممبر ڈیلیٹ کیے گئے ہیں — آپ انہیں دوبارہ ایڈ کر سکتے ہیں یا مستقل ڈیلیٹ کر سکتے ہیں۔
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('admin_panel')}
            style={{
              padding: '6px 12px',
              background: '#d9480f',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '12px',
              fontFamily: URDU_FONT_FAMILY
            }}
          >
            نوٹیفکیشن دیکھیں
          </button>
        </div>
      )}

      {statusMessage && (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '15px',
            borderRadius: '8px',
            background: '#e7f5ff',
            border: '1px solid #74c0fc',
            color: '#1864ab',
            fontWeight: 'bold',
            fontSize: '14px'
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* ڈیلیٹ وارننگ */}
      {pendingDeleteMember && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 999
          }}
        >
          <div
            style={{
              maxWidth: '380px',
              width: '100%',
              background: '#fff',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
              fontFamily: URDU_FONT_FAMILY,
              lineHeight: 2.0
            }}
          >
            <h3 style={{ marginTop: 0, color: '#c92a2a' }}>کیا آپ واقعی ڈیلیٹ کرنا چاہتے ہیں؟</h3>
            <p style={{ fontSize: '14px', color: '#334155' }}>
              ممبر: <strong>{pendingDeleteMember.name}</strong> ({pendingDeleteMember.code})
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => confirmRemoveMember(pendingDeleteMember)}
                style={{
                  padding: '9px 18px',
                  background: '#e03131',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontFamily: URDU_FONT_FAMILY
                }}
              >
                جی ہاں، ڈیلیٹ کریں
              </button>
              <button
                type="button"
                onClick={() => setPendingDeleteMember(null)}
                style={{
                  padding: '9px 16px',
                  background: '#e2e8f0',
                  color: '#1e293b',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontFamily: URDU_FONT_FAMILY
                }}
              >
                نہیں
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ایڈٹ فارم ماڈل */}
      {editingRecord && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 998,
            overflowY: 'auto'
          }}
        >
          <form
            onSubmit={handleSaveEdit}
            style={{
              maxWidth: '420px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#fff',
              borderRadius: '12px',
              padding: '20px',
              display: 'grid',
              gap: '10px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
              fontFamily: URDU_FONT_FAMILY,
              lineHeight: 2.0
            }}
          >
            <h3 style={{ margin: 0, color: '#162447' }}>
              {editingRecord.kind === 'leader' ? 'لیڈر ایڈٹ کریں' : 'ممبر ایڈٹ کریں'}
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: '74px',
                  height: '74px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: '2px solid #1e3c72',
                  background: '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {editPhoto ? (
                  <img
                    src={editPhoto}
                    alt="Edit preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: '11px', color: '#64748b' }}>تصویر نہیں</span>
                )}
              </div>

              <div style={{ display: 'grid', gap: '6px', flex: 1 }}>
                <input
                  ref={editFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onSelectEditFile}
                  style={{ maxWidth: '100%', fontSize: '12px' }}
                />
                {editPhoto && !editImgSrc && (
                  <button
                    type="button"
                    onClick={() => setEditPhoto(null)}
                    style={{
                      padding: '4px 10px',
                      background: '#ffe3e3',
                      color: '#c92a2a',
                      border: '1px solid #ffa8a8',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      width: 'fit-content',
                      fontFamily: URDU_FONT_FAMILY
                    }}
                  >
                    تصویر ہٹائیں
                  </button>
                )}
              </div>
            </div>

            {editImgSrc && (
              <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #1e3c72' }}>
                <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: '#1e3c72' }}>
                  تصویر کراپ کریں:
                </div>
                <ReactCrop
                  crop={editCrop}
                  onChange={(c) => setEditCrop(c)}
                  onComplete={(c) => setEditCompletedCrop(c)}
                  aspect={1}
                >
                  <img
                    ref={editImgRef}
                    src={editImgSrc}
                    onLoad={onEditImageLoad}
                    alt="Edit crop"
                    style={{ maxWidth: '100%', maxHeight: '220px', display: 'block', margin: '0 auto' }}
                  />
                </ReactCrop>
                <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={handleApplyEditCrop}
                    style={{ padding: '6px 12px', background: '#1e3c72', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', fontFamily: URDU_FONT_FAMILY }}
                  >
                    تصویر سیٹ کریں
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditImgSrc('');
                      if (editFileInputRef.current) editFileInputRef.current.value = '';
                    }}
                    style={{ padding: '6px 10px', background: '#eee', color: '#333', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontFamily: URDU_FONT_FAMILY }}
                  >
                    منسوخ
                  </button>
                </div>
              </div>
            )}

            <input
              type="text"
              placeholder="نام"
              value={editingRecord.name}
              onChange={(e) => setEditingRecord({ ...editingRecord, name: e.target.value })}
              style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: URDU_FONT_FAMILY }}
            />
            <input
              type="text"
              placeholder="عمر"
              value={editingRecord.age}
              onChange={(e) => setEditingRecord({ ...editingRecord, age: e.target.value })}
              style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: URDU_FONT_FAMILY }}
            />
            <input
              type="text"
              placeholder="موبائل نمبر"
              value={editingRecord.phone}
              onChange={(e) => setEditingRecord({ ...editingRecord, phone: e.target.value })}
              style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: URDU_FONT_FAMILY }}
            />
            <input
              type="text"
              placeholder="بلڈ گروپ"
              value={editingRecord.bloodGroup}
              onChange={(e) => setEditingRecord({ ...editingRecord, bloodGroup: e.target.value })}
              style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: URDU_FONT_FAMILY }}
            />
            {editingRecord.kind === 'member' && (
              <input
                type="text"
                placeholder="خاندان نمبر"
                value={editingRecord.familyNumber}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, familyNumber: e.target.value })
                }
                style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: URDU_FONT_FAMILY }}
              />
            )}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  padding: '8px 16px',
                  background: '#1e3c72',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontFamily: URDU_FONT_FAMILY
                }}
              >
                محفوظ کریں
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setEditImgSrc('');
                  setEditPhoto(null);
                }}
                style={{
                  padding: '8px 14px',
                  background: '#e2e8f0',
                  color: '#1e293b',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontFamily: URDU_FONT_FAMILY
                }}
              >
                بند کریں
              </button>
            </div>
          </form>
        </div>
      )}

      {/* سیکشن 1: مغل نیٹ ورک - بھکھی */}
      {activeSection === 'member_view' && (
        <div
          style={{
            padding: '18px',
            borderRadius: '14px',
            background: '#f8fafc',
            border: '1px solid #cbd5e1'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '16px',
              padding: '12px 16px',
              borderRadius: '10px',
              background: '#fff',
              border: '1px solid #e2e8f0'
            }}
          >
            <h2 style={{ margin: 0, color: '#162447', fontSize: '20px' }}>
              مغل نیٹ ورک - بھکھی
            </h2>
            <div
              style={{
                padding: '6px 14px',
                borderRadius: '20px',
                background: '#162447',
                color: '#ffd700',
                fontWeight: 'bold',
                fontSize: '14px'
              }}
            >
              ٹوٹل ممبرز: {members.length}
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <input
              type="text"
              placeholder="نام، ممبر کوڈ، موبائل نمبر یا بلڈ گروپ سے سرچ کریں..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: '8px',
                border: '1px solid #94a3b8',
                boxSizing: 'border-box',
                fontSize: '14px',
                background: '#fff',
                fontFamily: URDU_FONT_FAMILY
              }}
            />
          </div>

          {filteredMembers.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))',
                gap: '16px'
              }}
            >
              {filteredMembers.map((m) =>
                renderProfileCard({
                  idKey: m.id,
                  theme: 'blue',
                  titleLabel: 'ممبر کوڈ',
                  codeText: m.code,
                  photo: m.photo,
                  name: m.name,
                  age: m.age,
                  phone: m.phone,
                  bloodGroup: m.bloodGroup,
                  familyNumber: m.familyNumber,
                  addedBy: m.addedBy,
                  showAdminControls: false
                })
              )}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
              کوئی ممبر کارڈ نہیں ملا۔
            </div>
          )}
        </div>
      )}

      {/* سیکشن 2: ایڈمن پینل */}
      {activeSection === 'admin_panel' && isSuperAdmin && (
        <div
          style={{
            padding: '18px',
            borderRadius: '14px',
            background: '#fffdf4',
            border: '2px solid #d4af37'
          }}
        >
          <h2 style={{ marginTop: 0, color: '#8a5d00', fontSize: '20px' }}>
            ایڈمن پینل — جی میل اکاؤنٹس و لیڈرز
          </h2>

          <div style={{ display: 'grid', gap: '10px' }}>
            {registeredUsers.length > 0 ? (
              registeredUsers.map((u) => {
                const cleanMail = String(u.email || '').trim().toLowerCase();
                const assignedLeader = leaders.find(
                  (l) => String(l.email || '').trim().toLowerCase() === cleanMail
                );
                const isAdminMail = SUPER_ADMIN_EMAILS.includes(cleanMail);

                return (
                  <div
                    key={u.id || cleanMail}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      background: '#fff',
                      border: '1px solid #e2e8f0'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 'bold', color: '#162447' }}>{cleanMail}</div>
                      <small style={{ color: '#64748b' }}>
                        نام: {u.displayName || '---'} | آخری لاگ ان: {u.lastLoginAt || '---'}
                      </small>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      {isAdminMail ? (
                        <span
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            background: '#1e3c72',
                            color: '#ffd700',
                            fontWeight: 'bold',
                            fontSize: '12px'
                          }}
                        >
                          سپر ایڈمن
                        </span>
                      ) : assignedLeader ? (
                        <>
                          <span
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              background: '#e6fcf5',
                              color: '#0b7285',
                              border: '1px solid #66d9e8',
                              fontWeight: 'bold',
                              fontSize: '12px'
                            }}
                          >
                            لیڈر ({assignedLeader.leaderCode})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLeader(assignedLeader)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#e03131',
                              color: '#fff',
                              cursor: 'pointer',
                              fontWeight: 'bold',
                              fontSize: '12px',
                              fontFamily: URDU_FONT_FAMILY
                            }}
                          >
                            لیڈر ہٹائیں
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleMakeLeaderFromGmail(u)}
                          style={{
                            padding: '7px 14px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#aa771c',
                            color: '#fff',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            fontFamily: URDU_FONT_FAMILY
                          }}
                        >
                          میک لیڈر
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                ابھی تک کسی یوزر کی جی میل ریکارڈ نہیں ہوئی۔
              </div>
            )}
          </div>

          {removedHistory.length > 0 && (
            <div style={{ marginTop: '24px', padding: '14px', borderRadius: '10px', background: '#fff5f5', border: '1px solid #ffc9c9' }}>
              <h3 style={{ marginTop: 0, color: '#c92a2a', fontSize: '16px' }}>
                ڈیلیٹ شدہ ممبران کی اطلاع ({removedHistory.length})
              </h3>
              <div style={{ display: 'grid', gap: '8px' }}>
                {removedHistory.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px',
                      background: '#fff',
                      borderRadius: '6px',
                      border: '1px solid #ffd8a8'
                    }}
                  >
                    <div>
                      <strong>{item.name}</strong> ({item.code}) — ڈیلیٹ کرنے والے: {item.removedBy} ({item.removedAt})
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleRestoreMember(item)}
                        style={{ padding: '6px 12px', background: '#2f9e44', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontFamily: URDU_FONT_FAMILY }}
                      >
                        دوبارہ ایڈ کریں
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePermanentDelete(item)}
                        style={{ padding: '6px 12px', background: '#495057', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontFamily: URDU_FONT_FAMILY }}
                      >
                        ہمیشہ ڈیلیٹ کریں
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* سیکشن 3: لیڈرز سیکشن */}
      {activeSection === 'leader_view' && hasAnyRoleAccess && (
        <div
          style={{
            padding: '18px',
            borderRadius: '14px',
            background: '#f8fafc',
            border: '1px solid #cbd5e1'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '16px',
              padding: '12px 16px',
              borderRadius: '10px',
              background: isSuperAdmin ? '#eef3fa' : '#fff9e6',
              border: '1px solid #cbd5e1'
            }}
          >
            <div>
              <h2 style={{ margin: 0, color: '#162447', fontSize: '20px' }}>
                {isSuperAdmin
                  ? 'سپر ایڈمن — لیڈرز و ممبران ڈیش بورڈ'
                  : `لیڈر ڈیش بورڈ: ${matchedLeader?.name} (${matchedLeader?.leaderCode})`}
              </h2>
              <small style={{ color: '#475569' }}>
                جی میل: {userEmail || 'ایڈمن'}
              </small>
            </div>

            <button
              type="button"
              onClick={() => setShowAddMemberForm((prev) => !prev)}
              style={{
                padding: '9px 16px',
                background: '#1e3c72',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '14px',
                fontFamily: URDU_FONT_FAMILY
              }}
            >
              {showAddMemberForm ? 'فارم بند کریں' : '+ ایڈ ممبرز'}
            </button>
          </div>

          {showAddMemberForm && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', alignItems: 'start', marginBottom: '22px' }}>
              <form
                onSubmit={handleAddMember}
                style={{
                  display: 'grid',
                  gap: '10px',
                  padding: '16px',
                  borderRadius: '10px',
                  background: '#fff',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box'
                }}
              >
                <h3 style={{ margin: 0, color: '#1e3c72', fontSize: '17px' }}>ایڈ ممبرز</h3>
                <small style={{ color: '#555' }}>
                  اگلا ممبر نمبر: <strong>MN-{counters.lastMemberNum + 1}</strong> | ایڈ کرنے والے: <strong>{currentAdderName}</strong>
                </small>

                <input
                  type="text"
                  placeholder="ممبر کا پورا نام"
                  value={memberForm.name}
                  onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                  style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', fontFamily: URDU_FONT_FAMILY }}
                />
                <input
                  type="number"
                  placeholder="عمر (سال)"
                  value={memberForm.age}
                  onChange={(e) => setMemberForm({ ...memberForm, age: e.target.value })}
                  style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', fontFamily: URDU_FONT_FAMILY }}
                />
                <input
                  type="text"
                  placeholder="موبائل نمبر (03XXXXXXXXX)"
                  value={memberForm.phone}
                  onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                  style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', fontFamily: URDU_FONT_FAMILY }}
                />
                <input
                  type="text"
                  placeholder="بلڈ گروپ (مثلاً O+)"
                  value={memberForm.bloodGroup}
                  onChange={(e) => setMemberForm({ ...memberForm, bloodGroup: e.target.value })}
                  style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', fontFamily: URDU_FONT_FAMILY }}
                />
                <input
                  type="text"
                  placeholder="خاندان نمبر (آپشنل)"
                  value={memberForm.familyNumber}
                  onChange={(e) => setMemberForm({ ...memberForm, familyNumber: e.target.value })}
                  style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', fontFamily: URDU_FONT_FAMILY }}
                />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={onSelectFile}
                    style={{ maxWidth: '100%', fontSize: '13px' }}
                  />
                  {croppedImage && !imgSrc && (
                    <button
                      type="button"
                      onClick={() => setCroppedImage(null)}
                      style={{ padding: '4px 10px', background: '#ffe3e3', color: '#c92a2a', border: '1px solid #ffa8a8', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontFamily: URDU_FONT_FAMILY }}
                    >
                      تصویر ہٹائیں
                    </button>
                  )}
                </div>

                {imgSrc && (
                  <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #1e3c72' }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#1e3c72' }}>
                      تصویر کا حصہ منتخب کریں:
                    </div>
                    <ReactCrop
                      crop={crop}
                      onChange={(c) => setCrop(c)}
                      onComplete={(c) => setCompletedCrop(c)}
                      aspect={1}
                    >
                      <img
                        ref={imgRef}
                        src={imgSrc}
                        onLoad={onImageLoad}
                        alt="Crop preview"
                        style={{ maxWidth: '100%', maxHeight: '260px', display: 'block', margin: '0 auto' }}
                      />
                    </ReactCrop>
                    <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={handleCrop}
                        style={{ padding: '7px 14px', background: '#1e3c72', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontFamily: URDU_FONT_FAMILY }}
                      >
                        کراپ سیٹ کریں
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelCrop}
                        style={{ padding: '7px 12px', background: '#eee', color: '#333', border: 'none', borderRadius: '5px', cursor: 'pointer', fontFamily: URDU_FONT_FAMILY }}
                      >
                        منسوخ
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    padding: '11px',
                    background: '#1e3c72',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '15px',
                    fontFamily: URDU_FONT_FAMILY
                  }}
                >
                  {isSaving ? 'محفوظ ہو رہا ہے...' : 'ممبر محفوظ کریں'}
                </button>
              </form>

              <div style={{ textAlign: 'center' }}>
                <div
                  id="mughal-card"
                  style={{
                    width: '100%',
                    maxWidth: '350px',
                    minHeight: '450px',
                    margin: '0 auto',
                    padding: '20px',
                    borderRadius: '16px',
                    background: 'linear-gradient(145deg, #162447, #1f4068)',
                    color: '#fff',
                    boxSizing: 'border-box',
                    border: '2px solid #d4af37',
                    fontFamily: URDU_FONT_FAMILY,
                    lineHeight: 2.0
                  }}
                >
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#ffd700' }}>
                    مغل نیٹ ورک - بھکھی
                  </div>
                  <div style={{ fontSize: '13px', color: '#f1f5f9', marginBottom: '12px' }}>
                    کوڈ: <strong>{previewCard.code}</strong>
                  </div>

                  <div
                    style={{
                      width: '112px',
                      height: '112px',
                      margin: '0 auto 14px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '3px solid #ffd700',
                      background: '#0f1c36',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {croppedImage ? (
                      <img src={croppedImage} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: '12px', color: '#ccc' }}>تصویر نہیں</span>
                    )}
                  </div>

                  <div style={{ textAlign: 'right', lineHeight: 2.0, fontSize: '15px' }}>
                    <div><strong>نام:</strong> {previewCard.name || '---'}</div>
                    <div><strong>عمر:</strong> {previewCard.age || '---'}</div>
                    <div><strong>فون:</strong> {previewCard.phone || '---'}</div>
                    <div><strong>بلڈ گروپ:</strong> {previewCard.bloodGroup || '---'}</div>
                    {previewCard.familyNumber && (
                      <div><strong>خاندان نمبر:</strong> {previewCard.familyNumber}</div>
                    )}
                    <div><strong>ایڈ کرنے والے:</strong> {previewCard.addedBy || currentAdderName}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={downloadCard}
                  style={{
                    marginTop: '12px',
                    padding: '10px 18px',
                    background: '#2b8a3e',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    width: '100%',
                    maxWidth: '350px',
                    fontFamily: URDU_FONT_FAMILY
                  }}
                >
                  کارڈ ڈاؤن لوڈ کریں (PNG)
                </button>
              </div>
            </div>
          )}

          <div style={{ marginBottom: '18px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <input
              type="text"
              placeholder="نام، کوڈ، فون یا بلڈ گروپ سے تلاش کریں..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: '1 1 220px', padding: '10px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box', background: '#fff', fontFamily: URDU_FONT_FAMILY }}
            />
            {isSuperAdmin && (
              <select
                value={familyFilter}
                onChange={(e) => setFamilyFilter(e.target.value)}
                style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', minWidth: '150px', background: '#fff', fontFamily: URDU_FONT_FAMILY }}
              >
                <option value="ALL">تمام خاندان</option>
                <option value="UNASSIGNED">بغیر خاندان نمبر</option>
                {uniqueFamilies.map((fam) => (
                  <option key={fam} value={fam}>
                    خاندان: {fam}
                  </option>
                ))}
              </select>
            )}
          </div>

          {isSuperAdmin && directOrAdminMembers.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ color: '#1f4068', fontSize: '16px', marginBottom: '12px' }}>
                مین نیٹ ورک ممبران ({directOrAdminMembers.length})
              </h3>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))',
                  gap: '16px'
                }}
              >
                {directOrAdminMembers.map((m) =>
                  renderProfileCard({
                    idKey: m.id,
                    theme: 'blue',
                    titleLabel: 'ممبر کوڈ',
                    codeText: m.code,
                    photo: m.photo,
                    name: m.name,
                    age: m.age,
                    phone: m.phone,
                    bloodGroup: m.bloodGroup,
                    familyNumber: m.familyNumber,
                    addedBy: m.addedBy,
                    showAdminControls: true,
                    extraFooter: `تاریخ: ${m.createdAt || ''}`,
                    onViewCard: () => selectMemberForCard(m),
                    onEdit: () => startEditMember(m),
                    onAskDelete: () => setPendingDeleteMember(m)
                  })
                )}
              </div>
            </div>
          )}

          {leadersInSection.map((leader) => {
            const leaderMembers = filteredMembers.filter(
              (m) => m.leaderCode === leader.leaderCode
            );

            return (
              <div
                key={leader.id}
                style={{
                  marginBottom: '26px',
                  paddingTop: '14px',
                  borderTop: '2px dashed #cbd5e1'
                }}
              >
                <div style={{ marginBottom: '16px' }}>
                  {renderProfileCard({
                    idKey: leader.id,
                    theme: 'gold',
                    titleLabel: 'لیڈر کوڈ',
                    codeText: leader.leaderCode,
                    photo: leader.photo,
                    name: leader.name,
                    age: leader.age,
                    phone: leader.phone,
                    bloodGroup: leader.bloodGroup,
                    showAdminControls: isSuperAdmin,
                    extraFooter: `ای میل: ${leader.email || '---'} | ممبران: ${leaderMembers.length}`,
                    onEdit: isSuperAdmin ? () => startEditLeader(leader) : undefined
                  })}
                </div>

                {leaderMembers.length > 0 ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))',
                      gap: '16px'
                    }}
                  >
                    {leaderMembers.map((m) =>
                      renderProfileCard({
                        idKey: m.id,
                        theme: 'blue',
                        titleLabel: 'ممبر کوڈ',
                        codeText: m.code,
                        photo: m.photo,
                        name: m.name,
                        age: m.age,
                        phone: m.phone,
                        bloodGroup: m.bloodGroup,
                        familyNumber: m.familyNumber,
                        addedBy: m.addedBy,
                        showAdminControls: true,
                        extraFooter: `تاریخ: ${m.createdAt || ''}`,
                        onViewCard: () => selectMemberForCard(m),
                        onEdit: () => startEditMember(m),
                        onAskDelete: () => setPendingDeleteMember(m)
                      })
                    )}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
                    اس لیڈر کے تحت ابھی کوئی ممبر شامل نہیں ہے۔
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}