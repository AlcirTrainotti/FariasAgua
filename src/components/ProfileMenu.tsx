import { useState } from "react";
import { X, User, KeyRound, Camera } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadPublicFile, fileExtension } from "@/lib/storage";
import { useAuth } from "@/contexts/AuthContext";
import { roleLabels } from "@/lib/roles";

export default function ProfileMenu({ onClose }: { onClose: () => void }) {
  const { profile, session, refreshProfile } = useAuth();
  const [phone, setPhone] = useState(profile?.employee_phone ?? "");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  if (!profile) return null;

  async function handleSaveProfile() {
    setSavingProfile(true);
    setProfileError(null);
    setProfileMsg(null);
    try {
      let photoUrl: string | null = null;
      if (photoFile && session) {
        const path = `${session.user.id}/avatar.${fileExtension(photoFile)}`;
        photoUrl = await uploadPublicFile("avatars", path, photoFile);
      }
      const { error } = await supabase.rpc("update_own_profile", {
        p_photo_url: photoUrl,
        p_phone: phone || null,
      });
      if (error) throw error;
      setProfileMsg("Dados atualizados.");
      setPhotoFile(null);
      refreshProfile();
    } catch (e) {
      setProfileError((e as Error).message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword() {
    setPasswordError(null);
    setPasswordMsg(null);
    if (newPassword.length < 6) {
      setPasswordError("A senha precisa ter ao menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("As senhas não coincidem.");
      return;
    }
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (error) {
      setPasswordError(error.message);
      return;
    }
    setPasswordMsg("Senha alterada.");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[88vh] overflow-y-auto p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <h3 className="font-display font-semibold text-navy-dark text-[15px] flex items-center gap-2">
            <User size={17} /> Meu perfil
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <label className="relative h-16 w-16 rounded-full bg-navy-light flex items-center justify-center overflow-hidden cursor-pointer shrink-0 group">
            {photoPreview || profile.employee_photo_url ? (
              <img src={photoPreview ?? profile.employee_photo_url ?? undefined} alt="Foto de perfil" className="h-full w-full object-cover" />
            ) : (
              <span className="font-display font-semibold text-navy text-lg">
                {(profile.employee_name ?? "?").slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="absolute inset-0 bg-navy-dark/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Camera size={18} className="text-white" />
            </div>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setPhotoFile(file);
                setPhotoPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
          </label>
          <div>
            <div className="text-[14px] font-semibold text-ink">{profile.employee_name ?? "—"}</div>
            <div className="text-[12px] text-slate-500">{roleLabels[profile.role]}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">CPF: {profile.cpf}</div>
          </div>
        </div>

        <div className="mb-6">
          <label className="label">Telefone</label>
          <input className="input" placeholder="(47) 9 0000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
          {profileError && <p className="text-xs text-red-600 mt-2">{profileError}</p>}
          {profileMsg && <p className="text-xs text-emerald-700 mt-2">{profileMsg}</p>}
          <button className="btn-secondary mt-3" disabled={savingProfile} onClick={handleSaveProfile}>
            {savingProfile ? "Salvando…" : "Salvar foto/telefone"}
          </button>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h4 className="text-[13px] font-semibold text-navy-dark flex items-center gap-2 mb-3">
            <KeyRound size={15} /> Trocar senha
          </h4>
          <div className="space-y-3">
            <div>
              <label className="label">Nova senha</label>
              <input className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div>
              <label className="label">Confirmar nova senha</label>
              <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
          </div>
          {passwordError && <p className="text-xs text-red-600 mt-2">{passwordError}</p>}
          {passwordMsg && <p className="text-xs text-emerald-700 mt-2">{passwordMsg}</p>}
          <button className="btn-secondary mt-3" disabled={savingPassword || !newPassword} onClick={handleChangePassword}>
            {savingPassword ? "Salvando…" : "Trocar senha"}
          </button>
        </div>
      </div>
    </div>
  );
}
