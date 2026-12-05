import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://mcrqkinuaoyycrolqcpc.supabase.co',
  'sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH'
);
const $ = id => document.getElementById(id);
const requestForm = $('request-form');
const otpForm = $('otp-form');
const updateForm = $('update-form');
const message = $('message');
const show = (text, type = '') => {
  message.textContent = text;
  message.className = 'auth-message ' + type;
};
const resetUrl = new URL('reset-password.html', window.location.href).href;

function showPasswordForm() {
  requestForm.hidden = true;
  otpForm.hidden = true;
  updateForm.hidden = false;
  $('reset-intro').textContent = 'ยืนยันตัวตนสำเร็จแล้ว กรุณาตั้งรหัสผ่านใหม่';
}

// Supabase may return either a PKCE ?code= callback or an implicit token hash.
async function handleRecoveryCallback() {
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const queryError = url.searchParams.get('error_description') || hash.get('error_description');
  const errorCode = url.searchParams.get('error_code') || hash.get('error_code');
  if (queryError || errorCode) {
    show('ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่ (' + (errorCode || 'auth_error') + ')', 'error');
    return;
  }

  const code = url.searchParams.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      show('ลิงก์ยืนยันหมดอายุหรือถูกใช้แล้ว กรุณาขอลิงก์ใหม่', 'error');
      return;
    }
    window.history.replaceState({}, document.title, url.pathname);
    showPasswordForm();
    show('ยืนยันตัวตนสำเร็จ กรุณาตั้งรหัสผ่านใหม่', 'success');
    return;
  }

  const accessToken = hash.get('access_token');
  const refreshToken = hash.get('refresh_token');
  if (accessToken && refreshToken && (hash.get('type') === 'recovery' || hash.has('type'))) {
    const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) {
      show('ลิงก์ยืนยันหมดอายุหรือถูกใช้แล้ว กรุณาขอลิงก์ใหม่', 'error');
      return;
    }
    window.history.replaceState({}, document.title, url.pathname);
    showPasswordForm();
    show('ยืนยันตัวตนสำเร็จ กรุณาตั้งรหัสผ่านใหม่', 'success');
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    showPasswordForm();
    show('มี session สำหรับตั้งรหัสผ่านแล้ว กรุณากำหนดรหัสผ่านใหม่', 'success');
  }
}

requestForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = requestForm.querySelector('button');
  button.disabled = true;
  const email = $('email').value.trim().toLowerCase();
  show('กำลังส่งลิงก์รีเซ็ตรหัสผ่าน...');
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: resetUrl });
    if (error) throw error;
    show('หากอีเมลนี้เป็นบัญชีสมาชิก ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้ กรุณาเปิดอีเมลและคลิกลิงก์จากอุปกรณ์/เบราว์เซอร์นี้ ตรวจสอบ Inbox และ Spam ด้วย', 'success');
  } catch (error) {
    show(error.message || 'ส่งลิงก์รีเซ็ตไม่สำเร็จ', 'error');
  } finally {
    button.disabled = false;
  }
});

updateForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = updateForm.querySelector('button');
  const password = $('new-password').value;
  const confirm = $('confirm-password').value;
  if (password.length < 10) { show('รหัสผ่านต้องมีอย่างน้อย 10 ตัวอักษร', 'error'); return; }
  if (password !== confirm) { show('รหัสผ่านทั้งสองช่องไม่ตรงกัน', 'error'); return; }
  button.disabled = true;
  show('กำลังบันทึกรหัสผ่านใหม่...');
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('ไม่พบ session ยืนยันตัวตน กรุณาขอลิงก์รีเซ็ตใหม่');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    show('เปลี่ยนรหัสผ่านสำเร็จแล้ว คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้', 'success');
    updateForm.hidden = true;
    await supabase.auth.signOut();
  } catch (error) {
    show(error.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ', 'error');
  } finally {
    button.disabled = false;
  }
});

handleRecoveryCallback().catch(error => {
  console.error('Password recovery callback failed', error);
  show('ตรวจสอบลิงก์รีเซ็ตไม่สำเร็จ กรุณาขอลิงก์ใหม่', 'error');
});
