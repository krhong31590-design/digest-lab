import { createClient } from '@supabase/supabase-js';
import type { Store, ClassInfo } from './types';
import { DEFAULT_MENU, DEFAULT_RUBRIC } from './types';
import { localStore } from './localStore';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function makeSupabase(): Store {
  const sb = createClient(url!, key!);
  const toClass = (r: any): ClassInfo => ({ code: r.code, name: r.name, menu: r.menu, rubric: r.rubric });
  return {
    mode: 'supabase',
    async teacherLogin(email, password, signUp) {
      const { error } = signUp ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password });
      return error ? error.message : null;
    },
    async teacherLogout() { await sb.auth.signOut(); },
    async teacherSession() { return !!(await sb.auth.getSession()).data.session; },
    async createClass(name) {
      for (let i = 0; i < 8; i++) {
        const code = String(Math.floor(1000 + Math.random() * 9000));
        const { data, error } = await sb.from('classes').insert({ code, name, menu: DEFAULT_MENU, rubric: DEFAULT_RUBRIC }).select().single();
        if (!error) return toClass(data);
      }
      throw new Error('학급 생성 실패');
    },
    async myClasses() {
      const u = (await sb.auth.getUser()).data.user;
      const { data } = await sb.from('classes').select('*').eq('teacher_id', u?.id ?? '').order('created_at');
      return (data ?? []).map(toClass);
    },
    async saveClass(c) { await sb.from('classes').update({ name: c.name, menu: c.menu, rubric: c.rubric }).eq('code', c.code); },
    async scores(code) { const { data } = await sb.from('scores').select('*').eq('class_code', code); return (data ?? []) as any; },
    async saveScore(s) { await sb.from('scores').upsert(s); },
    async setPublished(id, v) { await sb.from('records').update({ published: v }).eq('id', id); },
    async getClass(code) { const { data } = await sb.from('classes').select('*').eq('code', code).maybeSingle(); return data ? toClass(data) : null; },
    async joinClass(code, number, name) {
      const { data: ex } = await sb.from('students').select('*').eq('class_code', code).eq('number', number).maybeSingle();
      if (ex) return ex.name === name ? (ex as any) : null;
      const { data, error } = await sb.from('students').insert({ class_code: code, number, name }).select().single();
      return error ? null : (data as any);
    },
    async students(code) { const { data } = await sb.from('students').select('*').eq('class_code', code).order('number'); return (data ?? []) as any; },
    async records(code, sid) {
      let q = sb.from('records').select('*').eq('class_code', code);
      if (sid) q = q.eq('student_id', sid);
      const { data } = await q.order('created_at'); return (data ?? []) as any;
    },
    async publishedRecords(code) {
      const { data } = await sb.from('records').select('*').eq('class_code', code).eq('published', true).eq('kind', 'cer'); return (data ?? []) as any;
    },
    async addRecord(r) {
      const { data, error } = await sb.from('records').insert(r).select().single();
      if (error) throw error; return data as any;
    },
    async groupResult(code, g) { const { data } = await sb.from('group_results').select('*').eq('class_code', code).eq('group_code', g).maybeSingle(); return (data as any) ?? null; },
    async groupResults(code) { const { data } = await sb.from('group_results').select('*').eq('class_code', code); return (data ?? []) as any; },
    async saveGroupResult(g) { await sb.from('group_results').upsert({ ...g, updated_at: new Date().toISOString() }, { onConflict: 'class_code,group_code' }); },
  };
}
export const store: Store = url && key ? makeSupabase() : localStore;
