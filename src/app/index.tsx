import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Clipboard, Alert } from 'react-native';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Message { id: string; sender: 'user' | 'ai'; text: string; }
const KEY = '@1मीत_v6';
const VOICES = [{ l: '🎭 सामान्य', p: 1.0, r: 0.95 }, { l: '🎙️ भारी', p: 0.78, r: 0.92 }, { l: '✨ मधुर', p: 1.22, r: 0.98 }];
const CLASSES = ['Class 5-8', 'Class 9-10', 'Class 11-12', 'Graduation'];
const BOARDS = ['CBSE', 'State Board', 'All Boards'];

export default function App() {
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Message[]>([{ id: '1', sender: 'ai', text: 'नमस्ते अमित! ऊपर Class और Board चुनें और कक्षा 5 से ग्रेजुएशन तक कोई भी सवाल पूछें!' }]);
  const [load, setLoad] = useState(false);
  const [short, setShort] = useState(true);
  const [speak, setSpeak] = useState(true);
  const [vIdx, setVIdx] = useState(0);
  const [cls, setCls] = useState('Class 9-10');
  const [brd, setBrd] = useState('State Board');
  const [spkId, setSpkId] = useState<string | null>(null);
  const ref = useRef<ScrollView>(null);

  useEffect(() => {
    const clean = (l: any[]) => { const v = l.filter(m => m.id === "1" || (Date.now() - Number(m.id)) < 10800000); return v.length ? v : [{ id: "1", sender: "ai", text: "नमस्ते अमित! कोई भी सवाल पूछें!" }]; }; AsyncStorage.getItem(KEY).then(s => { if (s) { const p = JSON.parse(s); if (Array.isArray(p) && p.length) setMsgs(clean(p)); } }).catch(() => {}); const t = setInterval(() => setMsgs(p => clean(p)), 60000); return () => clearInterval(t);
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(msgs)).catch(() => {});
  }, [msgs]);

  const say = (id: string, t: string) => {
    Speech.stop();
    if (spkId === id) { setSpkId(null); return; }
    setSpkId(id);
    const v = VOICES[vIdx];
    Speech.speak(t, { language: /[\u0900-\u097F]/.test(t) ? 'hi-IN' : 'en-US', pitch: v.p, rate: v.r, onDone: () => setSpkId(null), onStopped: () => setSpkId(null), onError: () => setSpkId(null) });
  };

  const ask = async (custom?: string) => {
    const q = custom || text;
    if (!q.trim() || load) return;
    Speech.stop(); setSpkId(null);
    setMsgs((p) => [...p, { id: Date.now().toString(), sender: 'user', text: `[${cls} | ${brd}] ${q.trim()}` }]);
    if (!custom) setText('');
    setLoad(true);

    const rule = short ? 'Keep answer short within 80 words.' : 'Explain in detail with examples.';
    const prompt = `You are a friendly Indian teacher for ${cls} (${brd}). ${rule} Reply in the exact language of user: ${q.trim()}`;
    const body = JSON.stringify({ model: 'llama3.2:1b', prompt, stream: false, keep_alive: '10m', options: { num_ctx: 512, num_predict: short ? 100 : 180, num_thread: 6 } });
    const urls = ["http://127.0.0.1:11434/api/generate", "http://localhost:11434/api/generate", "http://192.168.31"];
    let reply = '';

    for (const u of urls) {
      try {
        const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
        const d = await r.json();
        if (d?.response) { reply = d.response.trim(); break; }
      } catch (e) {}
    }

    if (reply) {
      const nid = (Date.now() + 1).toString();
      setMsgs((p) => [...p, { id: nid, sender: 'ai', text: reply }]);
      if (speak) say(nid, reply);
    } else {
      setMsgs((p) => [...p, { id: (Date.now() + 1).toString(), sender: 'ai', text: '⚠️ सर्वर रुका है। पहले Termux सेशन में ollama serve चेक करें।' }]);
    }
    setLoad(false);
  };

  const clear = async () => {
    Speech.stop(); setSpkId(null);
    const f: Message[] = [{ id: Date.now().toString(), sender: 'ai', text: 'चैट साफ़ हो गई है। नया सवाल पूछें!' }];
    setMsgs(f);
    await AsyncStorage.setItem(KEY, JSON.stringify(f));
  };

  return (
    <View style={s.c}>
      <View style={s.h}>
        <Text style={s.t}>अमित एपेक AI 🚀</Text>
        <View style={s.r}>
          <TouchableOpacity style={s.vb} onPress={() => { const n = (vIdx + 1) % VOICES.length; setVIdx(n); Alert.alert('वॉइस बदली गई!', VOICES[n].l); }}><Text style={s.vt}>{VOICES[vIdx].l}</Text></TouchableOpacity>
          <TouchableOpacity style={[s.bg, speak && s.bl]} onPress={() => { Speech.stop(); setSpeak(!speak); }}><Text style={s.bt}>{speak ? '🔊' : '🔇'}</Text></TouchableOpacity>
          <TouchableOpacity style={[s.bg, short && s.gr]} onPress={() => setShort(!short)}><Text style={s.bt}>{short ? '⚡' : '📖'}</Text></TouchableOpacity>
          <TouchableOpacity style={s.bg} onPress={clear}><Text style={s.bt}>🗑️</Text></TouchableOpacity>
        </View>
      </View>
      <View style={{ marginBottom: 8 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CLASSES.map((c) => <TouchableOpacity key={c} style={[s.pl, cls === c && s.ac]} onPress={() => setCls(c)}><Text style={s.pt}>{c}</Text></TouchableOpacity>)}
          {BOARDS.map((b) => <TouchableOpacity key={b} style={[s.pl, brd === b && s.ab]} onPress={() => setBrd(b)}><Text style={s.pt}>{b}</Text></TouchableOpacity>)}
        </ScrollView>
      </View>
      <ScrollView style={{ flex: 1, marginBottom: 8 }} ref={ref} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })}>
        {msgs.map((m) => (
          <View key={m.id} style={[s.bb, m.sender === 'user' ? s.ub : s.ab2]}>
            <Text style={s.sl}>{m.sender === 'user' ? 'आप' : `1मीत AI (${cls})`}</Text>
            <Text style={s.mt}>{m.text}</Text>
            {m.sender === 'ai' && (
              <View style={s.ar}>
                <TouchableOpacity style={s.cb} onPress={() => say(m.id, m.text)}><Text style={s.ct}>{spkId === m.id ? '⏹️ रोकें' : '🔊 सुनें'}</Text></TouchableOpacity>
                <TouchableOpacity style={s.cb} onPress={() => { Clipboard.setString(m.text); Alert.alert('कॉपी हो गया!'); }}><Text style={s.ct}>📋 कॉपी</Text></TouchableOpacity>
              </View>
            )}
          </View>
        ))}
        {load && <View style={s.r}><ActivityIndicator size="small" color="#007AFF" /><Text style={{ color: '#aaa', marginLeft: 8 }}>जवाब बन रहा है...</Text></View>}
      </ScrollView>
      <View style={{ marginBottom: 8 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {['सरल हिंदी में समझाओ', '5 मुख्य बिंदु लिखो', 'उदाहरण सहित बताओ', '3 महत्वपूर्ण प्रश्न दो'].map((i, x) => <TouchableOpacity key={x} style={s.ch} onPress={() => ask(i)}><Text style={s.cht}>{i}</Text></TouchableOpacity>)}
        </ScrollView>
      </View>
      <View style={s.ir}>
        <TextInput style={s.in} placeholder={`${cls} का सवाल पूछें...`} placeholderTextColor="#888" value={text} onChangeText={setText} multiline />
        <TouchableOpacity style={[s.sb, load && { backgroundColor: '#555' }]} onPress={() => ask()} disabled={load}><Text style={{ color: '#fff', fontWeight: 'bold' }}>{load ? '...' : 'भेजें ➤'}</Text></TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#121212', paddingTop: 40, paddingHorizontal: 14 },
  h: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingBottom: 8, paddingRight: 40, borderBottomWidth: 1, borderBottomColor: '#2a2a2a' },
  t: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  r: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  vb: { backgroundColor: '#312e81', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12 },
  vt: { color: '#c7d2fe', fontSize: 11, fontWeight: 'bold' },
  bg: { backgroundColor: '#2a2a2a', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 10 },
  gr: { backgroundColor: '#1b4d3e' }, bl: { backgroundColor: '#1e3a8a' },
  bt: { color: '#4ade80', fontSize: 12, fontWeight: 'bold' },
  pl: { backgroundColor: '#1e1e1e', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, marginRight: 6, borderWidth: 1, borderColor: '#333' },
  ac: { backgroundColor: '#1d4ed8', borderColor: '#60a5fa' }, ab: { backgroundColor: '#047857', borderColor: '#34d399' },
  pt: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  bb: { padding: 12, borderRadius: 12, marginBottom: 10, maxWidth: '88%' },
  ub: { backgroundColor: '#007AFF', alignSelf: 'flex-end', borderBottomRightRadius: 2 },
  ab2: { backgroundColor: '#222', alignSelf: 'flex-start', borderBottomLeftRadius: 2, borderWidth: 1, borderColor: '#333' },
  sl: { fontSize: 11, color: '#bbb', marginBottom: 4, fontWeight: 'bold' },
  mt: { color: '#fff', fontSize: 15, lineHeight: 22 },
  ar: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8, gap: 8 },
  cb: { backgroundColor: '#333', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  ct: { color: '#ddd', fontSize: 11 },
  ch: { backgroundColor: '#252525', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginRight: 8, borderWidth: 1, borderColor: '#383838' },
  cht: { color: '#60a5fa', fontSize: 13 },
  ir: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 8 },
  in: { flex: 1, backgroundColor: '#222', color: '#fff', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, fontSize: 15, maxHeight: 100, borderWidth: 1, borderColor: '#333' },
  sb: { backgroundColor: '#007AFF', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20 },
});
