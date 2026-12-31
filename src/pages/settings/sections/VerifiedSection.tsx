/**
 * @module pages/settings/sections/VerifiedSection.tsx
 * Verification request.
 */
import {
  GROUP_TITLE,
  PRIMARY_BUTTON,
  ROW_TEXT,
  ROW_TITLE,
  SECONDARY_BUTTON,
  SettingsHead,
} from '@/pages/settings/components/SettingsRows';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { errorMessage } from '@/utils/apiShapes';
import { FIGMA_ICONS } from '@/constants/media';
import { validateWithSchema, verificationRequestSchema } from '@/schemas/validationSchemas';
import { uploadFileToS3 } from '@/services/s3UploadService';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

/** What to do before applying; the first two open the page where it is done. */
export function VerificationChecklist({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, setSettingsSection } = panel;
  const done = ctrl.verificationStatus?.checklist;
  const steps = [
    {
      title: 'Complete your profile',
      text: done?.profileCompleted
        ? 'Completed. Your name, photo and bio are set.'
        : 'Use a clear profile photo, your name and an up-to-date bio.',
      page: 'personal-info',
    },
    {
      title: 'Keep your account secure',
      text: done?.securityEnabled
        ? 'Completed. Your account security is on.'
        : 'Turn on two-factor authentication and confirm your contact details.',
      page: 'password-security',
    },
    { title: 'Confirm your identity', text: 'Be ready to provide identification that matches your account.', page: '' },
  ];
  return (
    <div>
      {steps.map((step, i) => (
        <button
          key={step.title}
          type="button"
          disabled={!step.page}
          onClick={() => setSettingsSection(step.page)}
          className="flex w-full items-start border-b border-[#d9d9d9] py-3 text-left enabled:cursor-pointer md:pt-[23px] md:pb-6 dark:border-white/15"
        >
          <span className="w-12 shrink-0 text-[20px] leading-7 font-bold text-[#5f03ff] md:w-[72px] dark:text-[#b794ff]">
            0{i + 1}
          </span>
          <span>
            <span className={`${ROW_TITLE} text-black dark:text-white`}>{step.title}</span>
            <span className={`${ROW_TEXT} md:mt-2`}>{step.text}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Name, category and proof of a verification request. */
export function VerificationForm({ panel }: { panel: SettingsPanelState }) {
  const {
    proofInputRef,
    verFullName,
    setVerFullName,
    verCategory,
    setVerCategory,
    verDocType,
    setVerDocType,
    setVerDocUrl,
    verDocName,
    setVerDocName,
    uploadingProof,
    setUploadingProof,
    personalForm,
    showSaved,
  } = panel;

  return (
    <>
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
    </>
  );
}

/** Checks and sends the verification request. */
export function RequestVerificationButton({ panel }: { panel: SettingsPanelState }) {
  const {
    verFullName,
    setVerFullName,
    verCategory,
    setVerCategory,
    verDocType,
    setVerDocType,
    verDocUrl,
    setVerDocUrl,
    setVerDocName,
    uploadingProof,
    personalForm,
    showSaved,
    ctrl,
  } = panel;
  const isVerified = Boolean(ctrl.verificationStatus?.isVerified);

  return (
    <>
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
        className={PRIMARY_BUTTON}
      >
        {isVerified ? 'Verified' : 'Request verification'}
      </button>
    </>
  );
}

export function VerifiedSection({ panel }: { panel: SettingsPanelState }) {
  const { setSettingsSection, ctrl } = panel;
  const [applying, setApplying] = useState(false);
  const isVerified = Boolean(ctrl.verificationStatus?.isVerified);

  return (
    <div>
      <SettingsHead title="Verified" text="Help your community recognise your authentic account." />
      <div className="mt-[31px] flex min-h-[180px] items-start gap-10 rounded-[15px] bg-[#f2eefd] px-10 pt-10 pb-6 dark:bg-[#111827]">
        <img src={FIGMA_ICONS.verifiedBadgeBlue} alt="" className="mt-2.5 h-16 w-16 shrink-0 object-contain" />
        <div>
          <p className={GROUP_TITLE}>{isVerified ? 'Your account is verified.' : 'Stand out as yourself.'}</p>
          <p className="mt-4 text-[14px] leading-6 text-[#595959] dark:text-slate-300">
            A verified badge helps people identify the real account behind a creator, public figure or brand.
          </p>
        </div>
      </div>

      <h2 className={`mt-10 ${GROUP_TITLE}`}>Before you apply</h2>
      <VerificationChecklist panel={panel} />

      {applying && !isVerified && (
        <div className="mt-8">
          <VerificationForm panel={panel} />
        </div>
      )}

      <p className="mt-[51px] text-[16px] leading-6 font-medium text-black dark:text-white">Every request is reviewed</p>
      <p className="mt-3 text-[14px] leading-6 text-[#595959] dark:text-slate-400">
        Submitting a request doesn’t guarantee verification. You’ll be notified when a decision is available.
      </p>
      <div className="mt-7 flex flex-wrap justify-end gap-4">
        <button type="button" onClick={() => setSettingsSection('help')} className={SECONDARY_BUTTON}>
          Learn more
        </button>
        {applying || isVerified ? (
          <RequestVerificationButton panel={panel} />
        ) : (
          <button type="button" onClick={() => setApplying(true)} className={PRIMARY_BUTTON}>
            Request verification
          </button>
        )}
      </div>
    </div>
  );
}
