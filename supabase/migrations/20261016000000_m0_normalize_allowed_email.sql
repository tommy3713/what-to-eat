-- allowed_emails 寫入時自動正規化（轉小寫、去頭尾空白），
-- 廚師不小心輸入大寫或多打空白時不會報錯，對方也照樣能登入。
-- 登入端 Supabase Auth 本身就會把 email 轉小寫，handle_new_user 再以 lower() 比對，
-- 因此兩邊都是小寫。保留原本的 check 作為最後防線（BEFORE trigger 會先執行，正常情況不會觸發）。

create function public.normalize_allowed_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

create trigger normalize_email
  before insert or update of email on public.allowed_emails
  for each row execute function public.normalize_allowed_email();

-- 既有資料一併正規化（check 已保證小寫，這裡只會處理頭尾空白）
update public.allowed_emails
set email = lower(trim(email))
where email <> lower(trim(email));
