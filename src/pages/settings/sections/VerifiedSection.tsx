/**
 * @module pages/settings/sections/VerifiedSection.tsx
 * Verification request.
 */
import { InfoCard, SettingsHead } from '@/pages/settings/components/SettingsRows';
import toast from 'react-hot-toast';
import { BadgeCheck } from 'lucide-react';
import { VerifiedBadge } from '@/components/common/VerifiedBadge';
import { errorMessage } from '@/utils/apiShapes';
import { FIGMA_ICONS } from '@/constants/media';
import { validateWithSchema, verificationRequestSchema } from '@/schemas/validationSchemas';
import { uploadFileToS3 } from '@/services/s3UploadService';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function VerifiedSection({ panel }: { panel: SettingsPanelState }) {
  const {
    proofInputRef,
    verFullName,
    setVerFullName,
    verCategory,
    setVerCategory,
    verDocType,
    setVerDocType,
    verDocUrl,
    setVerDocUrl,
    verDocName,
    setVerDocName,
    uploadingProof,
    setUploadingProof,
    setSettingsSection,
    personalForm,
    showSaved,
    ctrl,
  } = panel;

  const isVerified = Boolean(ctrl.verificationStatus?.isVerified);
  const { userProfile } = ctrl;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-2 py-3 md:hidden">
        <img src={userProfile.avatar} alt="" className="h-16 w-16 rounded-full object-cover" />
        <p className="text-[18px] leading-6 font-bold text-black dark:text-white">{userProfile.name}</p>
        <p className="flex items-center gap-1.5 text-[12px] leading-4 font-medium text-black dark:text-slate-300">
          {isVerified && <VerifiedBadge size={14} />}
          {isVerified ? 'Verified' : 'Not verified yet'}
        </p>
      </div>
      <SettingsHead
        title="Verified"
        text="Help your community recognise your authentic account."
        phoneTitle="Authentically you"
        phoneText="Your verified badge helps people know they're connecting with the real you."
      />

      <div className="md:hidden">
        <InfoCard
          icon={BadgeCheck}
          title={isVerified ? 'Your account is verified' : 'Stand out as yourself'}
          text={
            isVerified
              ? 'Your badge is visible on your profile and posts.'
              : 'A verified badge helps people identify the real account behind a creator, public figure or brand.'
          }
        />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 max-md:hidden rounded-[18px] bg-[#f2eefd] p-7 dark:bg-[#5f03ff]/15">
        <img
          src={FIGMA_ICONS.verifiedBadgeBlue}
          alt="Verified badge"
          className="h-[64px] w-[64px] shrink-0 object-contain"
        />
        <div>
          <p className="text-[17px] font-bold text-black dark:text-white">
            Stand out as yourself.
          </p>
          <p className="mt-1.5 text-[13px] text-[#666666] dark:text-slate-300">
            A verified badge helps people identify the real account behind a creator, public
            figure or brand.
          </p>
        </div>
      </div>

      <h2 className="text-[16px] font-bold text-black dark:text-white">Before you apply</h2>

      <div className="divide-y divide-[#ececf1] dark:divide-white/10">
        {[
          [
            '01',
            'Complete your profile',
            ctrl.verificationStatus?.checklist?.profileCompleted
              ? 'Completed — profile name, photo, and bio are set.'
              : 'Use a clear profile photo, your name and an up-to-date bio.',
          ],
          [
            '02',
            'Keep your account secure',
            ctrl.verificationStatus?.checklist?.securityEnabled
              ? 'Completed — security verification is active.'
              : 'Turn on two-factor authentication and confirm your contact details.',
          ],
          ['03', 'Confirm your identity', 'Upload a government-issued ID or official business proof below.'],
        ].map(([num, title, desc]) => (
          <div key={num} className="flex items-start gap-6 py-4">
            <span className="text-[15px] font-bold text-[#5f03ff] dark:text-[#b794ff]">{num}</span>
            <div>
              <p className="text-[14px] font-semibold text-black dark:text-white">{title}</p>
              <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Proof Upload Application Form */}
      <div className="space-y-4 rounded-[18px] border border-[#ececf1] bg-[#fafafa] p-5 dark:border-white/10 dark:bg-[#111827]">
        <h3 className="text-[15px] font-bold text-black dark:text-white">
          Submit Identity Proof
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-[12.5px] font-semibold text-black dark:text-white">
              Full legal name
            </span>
            <input
              type="text"
              value={verFullName ?? personalForm.name}
              onChange={(e) => setVerFullName(e.target.value)}
              placeholder="As shown on your ID"
              className="mt-1.5 h-[46px] w-full rounded-[12px] border border-[#d0d5dd] bg-white px-3.5 text-[13px] outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-semibold text-black dark:text-white">
              Category
            </span>
            <select
              value={verCategory}
              onChange={(e) => setVerCategory(e.target.value)}
              className="mt-1.5 h-[46px] w-full rounded-[12px] border border-[#d0d5dd] bg-white px-3.5 text-[13px] outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
            >
              <option value="creator">Creator / Influencer</option>
              <option value="public_figure">Public Figure</option>
              <option value="brand">Brand / Business</option>
              <option value="journalist">Journalist / Media</option>
              <option value="organization">Organization</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[12.5px] font-semibold text-black dark:text-white">
              Document type
            </span>
            <select
              value={verDocType}
              onChange={(e) => setVerDocType(e.target.value)}
              className="mt-1.5 h-[46px] w-full rounded-[12px] border border-[#d0d5dd] bg-white px-3.5 text-[13px] outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
            >
              <option value="national_id">National ID</option>
              <option value="passport">Passport</option>
              <option value="drivers_license">Driver&apos;s License</option>
              <option value="business_registration">Business Registration</option>
            </select>
          </label>

          <div>
            <span className="text-[12.5px] font-semibold text-black dark:text-white">
              Upload ID / Proof document
            </span>
            <input
              ref={proofInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadingProof(true);
                try {
                  const uploaded = await uploadFileToS3(file);
                  setVerDocUrl(uploaded.publicUrl);
                  setVerDocName(file.name);
                  showSaved('Proof document uploaded');
                } catch (error) {
                  toast.error(errorMessage(error, 'Proof upload failed'));
                } finally {
                  setUploadingProof(false);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              disabled={uploadingProof}
              onClick={() => proofInputRef.current?.click()}
              className="mt-1.5 flex h-[46px] w-full items-center justify-center rounded-[12px] border border-dashed border-[#5f03ff]/60 bg-[#f2eefd]/60 px-4 text-[13px] font-semibold text-[#5f03ff] transition hover:bg-[#f2eefd] disabled:opacity-50 dark:bg-[#5f03ff]/15 dark:text-[#b794ff] dark:hover:bg-[#5f03ff]/25 cursor-pointer"
            >
              {uploadingProof
                ? 'Uploading proof...'
                : verDocName
                  ? `Uploaded: ${verDocName}`
                  : 'Choose ID / Proof file'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <div>
          <p className="text-[14px] font-bold text-black dark:text-white">
            Every request is reviewed
          </p>
          <p className="mt-0.5 text-[12px] text-[#737373] dark:text-slate-400">
            Submitting a request doesn’t guarantee verification. You’ll be notified when a
            decision is available. Paid creator checkout &amp; subscriptions are coming soon in Phase 2.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSettingsSection('faq')}
            className="h-[44px] rounded-full border border-[#d0d5dd] px-7 text-[13px] font-semibold text-black dark:border-white/20 dark:text-white cursor-pointer"
          >
            Learn more
          </button>
          <button
            type="button"
            disabled={isVerified || uploadingProof}
            onClick={async () => {
              const fullName = (verFullName ?? personalForm.name).trim();
              const check = validateWithSchema(verificationRequestSchema, {
                fullName,
                documentUrl: verDocUrl,
              });
              if (!check.success) {
                toast.error(check.error);
                return;
              }
              try {
                await ctrl
                  .submitVerification({
                    fullName: check.data.fullName,
                    category: verCategory,
                    documentType: verDocType,
                    documentUrl: check.data.documentUrl,
                  })
                  .unwrap();
                setVerFullName(null);
                setVerCategory('creator');
                setVerDocType('national_id');
                setVerDocUrl('');
                setVerDocName('');
                showSaved('Verification request submitted');
              } catch (error) {
                toast.error(errorMessage(error, 'Verification request failed'));
              }
            }}
            className="h-[44px] rounded-[12px] bg-[#5f03ff] px-7 text-[13px] font-semibold text-white hover:bg-[#4900cc] disabled:opacity-60 cursor-pointer"
          >
            {isVerified ? 'Verified' : 'Request verification'}
          </button>
        </div>
      </div>
    </div>
  );
}
