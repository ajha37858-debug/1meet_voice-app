import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert, SafeAreaView, Modal
} from 'react-native';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TESTS = [
  {
    id: 'rrb', badge: '🔥 AI Recommended', cat: 'Railway',
    title: 'Railway RRB NTPC & Group-D', sub: 'CBT-1 AI Smart Mock | Bilingual',
    time: 15, mark: '+1 / -0.33',
    qs: [
      {
        hi: '₹480 में बेचने पर 20% हानि होती है, 20% लाभ के लिए कितने में बेचें?',
        en: 'Selling for ₹480 gives 20% loss. Selling price for 20% profit?',
        opts: ['₹600', '₹720', '₹680', '₹750'], ans: 1,
      },
      {
        hi: 'भारत का सबसे लंबा रेलवे प्लेटफॉर्म कहाँ स्थित है?',
        en: 'Where is the longest railway platform in India?',
        opts: ['गोरखपुर', 'हुब्बल्लि (Hubballi)', 'खड़गपुर', 'कोल्लम'], ans: 1,
      },
    ],
  },
  {
    id: 'bihar', badge: '⭐ State Top', cat: 'Bihar Special',
    title: 'Bihar Police & BPSC Special', sub: 'राज्य विशेष व सामान्य अध्ययन | AI Clue',
    time: 15, mark: '+1 / -0.25',
    qs: [
      {
        hi: 'बिहार में 1857 की क्रांति का नेतृत्व जगदीशपुर से किसने किया?',
        en: 'Who led the 1857 revolt in Bihar from Jagdishpur?',
        opts: ['पीर अली', 'बाबू वीर कुँवर सिंह', 'सच्चिदानंद सिन्हा', 'राजकुमार शुक्ल'], ans: 1,
      },
    ],
  },
  {
    id: 'ssc', badge: '⚡ Speed Test', cat: 'SSC',
    title: 'SSC CGL & CHSL Tier-1', sub: 'TCS Latest Pattern | Speed Detector',
    time: 15, mark: '+2 / -0.50',
    qs: [
      {
        hi: 'राष्ट्रपति को अध्यादेश जारी करने की शक्ति किस अनुच्छेद में है?',
        en: 'Which Article gives President power to promulgate Ordinances?',
        opts: ['अनुच्छेद 123', 'अनुच्छेद 213', 'अनुच्छेद 143', 'अनुच्छेद 356'], ans: 0,
      },
    ],
  },
];

export default function MockTestAI() {
  const [lang, setLang] = useState<'hi' | 'en'>('hi');
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [apiKey, setApiKey] = useState('');
  const [modal, setModal] = useState(false);
  const [tempKey, setTempKey] = useState('');

  const [test, setTest] = useState<any>(null);
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [idx, setIdx] = useState(0);
  const [ans, setAns] = useState<(number | null)[]>([]);
  const [aiText, setAiText] = useState('');
  const [loading, setLoading] = useState(false);
  const [doubt, setDoubt] = useState('');
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);

  useEffect(() => {
    AsyncStorage.getItem('@gemini_key').then(k => k && setApiKey(k));
    AsyncStorage.getItem('@mistakes').then(m => m && setMistakes(JSON.parse(m)));
    AsyncStorage.getItem('@bookmarks').then(b => b && setBookmarks(JSON.parse(b)));
  }, []);

  const saveKey = async () => {
    await AsyncStorage.setItem('@gemini_key', tempKey.trim());
    setApiKey(tempKey.trim());
    setModal(false);
    Alert.alert('सफल', 'API Key सेव हो गई!');
  };

  const askAI = async (userPrompt: string) => {
    if (!apiKey) { setTempKey(''); setModal(true); return; }
    setLoading(true);
    setAiText('');
    try {
      const sys = 'तुम एक स्मार्ट और दोस्ताना AI गुरु हो। सीधा, सरल और बिंदुवार जवाब दो। भाषा: ' + (lang === 'hi' ? 'हिंदी' : 'English');
      const res = await fetch(
        'https://googleapis.com' + apiKey,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sys }] },
            contents: [{ parts: [{ text: userPrompt }] }],
          }),
        }
      );
      const data = await res.json();
      setAiText(data.error ? 'त्रुटि: ' + data.error.message : (data.candidates?.[0]?.content?.parts?.[0]?.text || 'कोई जवाब नहीं'));
    } catch (e: any) {
      setAiText('नेटवर्क समस्या: ' + e.message);
    }
    setLoading(false);
  };

  const startTest = (t: any, m: 'practice' | 'exam') => {
    setTest(t); setMode(m); setIdx(0);
    setAns(new Array(t.qs.length).fill(null));
    setAiText('');
  };

  const pickOpt = (i: number) => {
    const copy = [...ans];
    copy[idx] = i;
    setAns(copy);
    const q = test.qs[idx];
    if (i !== q.ans && !mistakes.some(x => x.hi === q.hi)) {
      const upd = [q, ...mistakes];
      setMistakes(upd);
      AsyncStorage.setItem('@mistakes', JSON.stringify(upd));
    }
  };
  if (test) {
    const q = test.qs[idx];
    const sel = ans[idx];
    return (
      <SafeAreaView style={s.bg}>
        <View style={s.topBar}>
          <View>
            <Text style={s.tag}>{mode === 'practice' ? '🧠 AI PRACTICE' : '🚀 EXAM MODE'}</Text>
            <Text style={s.title}>{test.title}</Text>
          </View>
          <TouchableOpacity onPress={() => { Speech.stop(); setTest(null); }} style={s.closeBtn}>
            <Text style={s.closeTxt}>बंद करें ✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={s.card}>
            <View style={s.rowBetween}>
              <Text style={s.sub}>प्रश्न {idx + 1} / {test.qs.length}</Text>
              <TouchableOpacity onPress={() => {
                const upd = [q, ...bookmarks.filter(x => x.hi !== q.hi)];
                setBookmarks(upd);
                AsyncStorage.setItem('@bookmarks', JSON.stringify(upd));
                Alert.alert('सेव', 'बुकमार्क तिजोरी में जोड़ा गया!');
              }}>
                <Text style={{ color: '#38bdf8', fontSize: 12 }}>🔖 बुकमार्क</Text>
              </TouchableOpacity>
            </View>
            <Text style={s.qTxt}>{lang === 'hi' ? q.hi : q.en}</Text>
            {q.opts.map((o: string, i: number) => {
              let st = s.opt;
              if (mode === 'practice' && sel !== null) {
                if (i === q.ans) st = s.optOk;
                else if (i === sel) st = s.optBad;
              } else if (i === sel) st = s.optSel;
              return (
                <TouchableOpacity key={i} onPress={() => pickOpt(i)} style={[s.optBase, st]}>
                  <Text style={s.optTxt}>{String.fromCharCode(65 + i)}. {o}</Text>
                </TouchableOpacity>
              );
            })}
            {mode === 'practice' && (
              <View style={s.aiBox}>
                <Text style={s.aiTitle}>🤖 AI गुरु Help</Text>
                <View style={s.rowGap}>
                  <TouchableOpacity style={s.clueBtn} onPress={() => askAI('सीधा उत्तर बताए बिना इस सवाल का छोटा हिंट दें: ' + q.hi)}>
                    <Text style={s.clueTxt}>💡 AI Clue</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.expBtn} onPress={() => askAI('इस प्रश्न की शॉर्ट ट्रिक और व्याख्या बताएं: ' + q.hi + ' | सही उत्तर: ' + q.opts[q.ans])}>
                    <Text style={s.expTxt}>🧠 पूरी व्याख्या</Text>
                  </TouchableOpacity>
                </View>
                {loading && <ActivityIndicator color="#38bdf8" style={{ marginTop: 10 }} />}
                {aiText !== '' && (
                  <View style={s.replyBox}>
                    <TouchableOpacity onPress={() => Speech.speak(aiText, { language: 'hi-IN' })}>
                      <Text style={{ color: '#fbbf24', fontSize: 12, marginBottom: 4 }}>🔊 बोलकर सुनें</Text>
                    </TouchableOpacity>
                    <Text style={s.replyTxt}>{aiText}</Text>
                  </View>
                )}
                <View style={s.doubtRow}>
                  <TextInput value={doubt} onChangeText={setDoubt} placeholder="डाउट पूछें..." placeholderTextColor="#64748b" style={s.input} />
                  <TouchableOpacity style={s.sendBtn} onPress={() => { if (doubt.trim()) { askAI('प्रश्न: ' + q.hi + ' | डाउट: ' + doubt); setDoubt(''); } }}>
                    <Text style={{ color: '#fff', fontWeight: '700' }}>भेजें</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
          <View style={[s.rowGap, { marginTop: 14 }]}>
            <TouchableOpacity disabled={idx === 0} onPress={() => { setIdx(idx - 1); setAiText(''); }} style={[s.navBtn, { backgroundColor: '#1e293b' }]}>
              <Text style={s.navTxt}>⬅ पिछला</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              if (idx < test.qs.length - 1) { setIdx(idx + 1); setAiText(''); }
              else { Alert.alert('पूरा हुआ!', 'टेस्ट सबमिट हो गया।'); setTest(null); }
            }} style={[s.navBtn, { backgroundColor: '#10b981' }]}>
              <Text style={s.navTxt}>{idx === test.qs.length - 1 ? 'सबमिट ✅' : 'अगला ➡'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={s.bg}>
      <View style={s.topBar}>
        <View style={s.rowGap}>
          <View style={s.logo}><Text style={s.logoTxt}>MT</Text></View>
          <View>
            <Text style={s.title}>MOCK TEST AI</Text>
            <Text style={{ color: '#fbbf24', fontSize: 11 }}>🔥 Streak: 3 | Next-Gen CBT</Text>
          </View>
        </View>
        <View style={s.rowGap}>
          <TouchableOpacity onPress={() => { setTempKey(apiKey); setModal(true); }} style={s.pill}><Text style={{ color: '#fbbf24', fontSize: 12 }}>🔑 Key</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')} style={s.pill}><Text style={{ color: '#38bdf8', fontSize: 12 }}>🌐 {lang === 'hi' ? 'हिं/EN' : 'EN/हिं'}</Text></TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <TextInput value={search} onChangeText={setSearch} placeholder="🔍 परीक्षा खोजें (Railway, BPSC, SSC)..." placeholderTextColor="#64748b" style={s.search} />

        <View style={[s.rowGap, { marginTop: 12 }]}>
          <TouchableOpacity style={[s.vault, { borderColor: '#f59e0b55' }]} onPress={() => mistakes.length ? startTest({ title: 'गलतियों की डायरी', qs: mistakes }, 'practice') : Alert.alert('खाली', 'कोई गलत सवाल नहीं है')}>
            <Text style={{ color: '#fbbf24', fontSize: 18, fontWeight: '800' }}>📓 {mistakes.length}</Text>
            <Text style={s.vTitle}>गलतियों की डायरी</Text>
            <Text style={s.sub}>कमज़ोर सवाल हल करें</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.vault, { borderColor: '#38bdf855' }]} onPress={() => bookmarks.length ? startTest({ title: 'बुकमार्क तिजोरी', qs: bookmarks }, 'practice') : Alert.alert('खाली', 'कोई बुकमार्क नहीं है')}>
            <Text style={{ color: '#38bdf8', fontSize: 18, fontWeight: '800' }}>🔖 {bookmarks.length}</Text>
            <Text style={s.vTitle}>बुकमार्क तिजोरी</Text>
            <Text style={s.sub}>खास सवाल रिवीजन</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 14 }}>
          {['All', 'Railway', 'SSC', 'Bihar Special'].map(c => (
            <TouchableOpacity key={c} onPress={() => setCat(c)} style={[s.cat, cat === c && s.catOn]}>
              <Text style={[s.catTxt, cat === c && s.catTxtOn]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[s.title, { marginBottom: 10 }]}>⚡ AI स्मार्ट टेस्ट सीरीज़ चुनें</Text>

        {TESTS.filter(t => (cat === 'All' || t.cat === cat) && t.title.toLowerCase().includes(search.toLowerCase())).map(t => (
          <View key={t.id} style={s.card}>
            <View style={s.rowBetween}>
              <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '700' }}>{t.badge}</Text>
              <Text style={{ color: '#38bdf8', fontSize: 11 }}>{t.cat}</Text>
            </View>
            <Text style={[s.title, { fontSize: 17, marginTop: 6 }]}>{t.title}</Text>
            <Text style={s.sub}>{t.sub}</Text>
            <View style={s.meta}>
              <Text style={s.metaTxt}>📝 {t.qs.length} Qs</Text>
              <Text style={s.metaTxt}>⏱️ {t.time} Mins</Text>
              <Text style={[s.metaTxt, { color: '#f87171' }]}>🎯 {t.mark}</Text>
            </View>
            <View style={s.rowGap}>
              <TouchableOpacity onPress={() => startTest(t, 'practice')} style={s.pracBtn}><Text style={{ color: '#38bdf8', fontWeight: '700' }}>🧠 AI Practice</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => startTest(t, 'exam')} style={s.examBtn}><Text style={{ color: '#fff', fontWeight: '800' }}>🚀 Exam Mode →</Text></TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={modal} transparent animationType="fade">
        <View style={s.modalBg}>
          <View style={s.modalCard}>
            <Text style={s.title}>🔑 Gemini API Key डालें</Text>
            <TextInput value={tempKey} onChangeText={setTempKey} placeholder="AIzaSy..." placeholderTextColor="#64748b" secureTextEntry style={[s.search, { marginVertical: 12 }]} />
            <View style={[s.rowGap, { justifyContent: 'flex-end' }]}>
              <TouchableOpacity onPress={() => setModal(false)} style={s.pill}><Text style={{ color: '#cbd5e1' }}>बंद</Text></TouchableOpacity>
              <TouchableOpacity onPress={saveKey} style={[s.pill, { backgroundColor: '#38bdf8' }]}><Text style={{ color: '#0f172a', fontWeight: '700' }}>सेव करें</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#0b1120' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderColor: '#1e293b' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#f59e0b22', borderWidth: 1, borderColor: '#f59e0b66', alignItems: 'center', justifyContent: 'center' },
  logoTxt: { color: '#fbbf24', fontWeight: '800', fontSize: 15 },
  title: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sub: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  tag: { color: '#38bdf8', fontSize: 11, fontWeight: '800' },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18, backgroundColor: '#1e293b' },
  search: { backgroundColor: '#131c31', borderWidth: 1, borderColor: '#1e293b', borderRadius: 12, padding: 12, color: '#fff' },
  vault: { flex: 1, backgroundColor: '#131c31', borderWidth: 1, borderRadius: 14, padding: 14 },
  vTitle: { color: '#fff', fontWeight: '700', fontSize: 14, marginTop: 4 },
  cat: { paddingHorizontal: 15, paddingVertical: 7, borderRadius: 18, backgroundColor: '#1e293b', marginRight: 8 },
  catOn: { backgroundColor: '#38bdf8' },
  catTxt: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
  catTxtOn: { color: '#0f172a', fontWeight: '800' },
  card: { backgroundColor: '#131c31', borderWidth: 1, borderColor: '#1e293b', borderRadius: 16, padding: 15, marginBottom: 14 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#0b1120', padding: 10, borderRadius: 10, marginVertical: 12 },
  metaTxt: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
  pracBtn: { flex: 1, padding: 11, borderRadius: 10, backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#38bdf866', alignItems: 'center' },
  examBtn: { flex: 1, padding: 11, borderRadius: 10, backgroundColor: '#10b981', alignItems: 'center' },
  closeBtn: { padding: 8, backgroundColor: '#ef444422', borderRadius: 8 },
  closeTxt: { color: '#f87171', fontSize: 12, fontWeight: '700' },
  qTxt: { color: '#fff', fontSize: 16, fontWeight: '700', lineHeight: 24, marginVertical: 14 },
  optBase: { padding: 13, borderRadius: 12, borderWidth: 1, marginBottom: 9 },
  opt: { backgroundColor: '#0b1120', borderColor: '#1e293b' },
  optSel: { backgroundColor: '#0ea5e922', borderColor: '#38bdf8' },
  optOk: { backgroundColor: '#10b98122', borderColor: '#10b981' },
  optBad: { backgroundColor: '#ef444422', borderColor: '#ef4444' },
  optTxt: { color: '#f1f5f9', fontSize: 14, fontWeight: '600' },
  aiBox: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: '#1e293b' },
  aiTitle: { color: '#38bdf8', fontSize: 13, fontWeight: '800', marginBottom: 8 },
  clueBtn: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: '#f59e0b22', borderWidth: 1, borderColor: '#f59e0b66', alignItems: 'center' },
  clueTxt: { color: '#fbbf24', fontSize: 12, fontWeight: '700' },
  expBtn: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: '#0ea5e922', borderWidth: 1, borderColor: '#0ea5e966', alignItems: 'center' },
  expTxt: { color: '#38bdf8', fontSize: 12, fontWeight: '700' },
  replyBox: { marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: '#0b1120', borderWidth: 1, borderColor: '#38bdf855' },
  replyTxt: { color: '#e2e8f0', fontSize: 13, lineHeight: 20 },
  doubtRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  input: { flex: 1, backgroundColor: '#0b1120', borderWidth: 1, borderColor: '#334155', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, color: '#fff', fontSize: 13 },
  sendBtn: { backgroundColor: '#4f46e5', paddingHorizontal: 15, justifyContent: 'center', borderRadius: 10 },
  navBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  navTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#131c31', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#334155' },
});
