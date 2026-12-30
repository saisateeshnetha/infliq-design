/**
 * @module pages/settings/useSettingsPanelState.ts
 * State and actions of all settings pages. Kept in one place so nothing typed is lost when switching pages.
 */
import { useRef, useState } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  useCheckUsernameQuery,
  useCreateSupportTicketMutation,
  useGetSettingsContentBundleQuery,
  useGetSupportTicketsQuery,
  useSendTestPushNotificationMutation,
} from '@/services/api';
import type { useProfileSettingsController } from '@/hooks/controllers/useProfileSettingsController';
import { useAppTranslation } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useCloseFriendsCount } from '@/hooks/useCloseFriendsCount';

export interface SettingsPanelsProps {
  ctrl: ReturnType<typeof useProfileSettingsController>;
  isDark: boolean;
  onToggleTheme?: () => void;
  onOpenProfile?: (userId: string, handle?: string) => void;
}

export function useSettingsPanelState({ ctrl, isDark, onToggleTheme, onOpenProfile }: SettingsPanelsProps) {
  const {
    settingsSection,
    setSettingsSection,
    personalForm,
    setPersonalForm,
    userProfile,
    savedNotice,
    showSaved,
    toggles,
    toggleSetting,
    languages,
    selectedLanguage,
    setSelectedLanguage,
    followingList,
    toggleFollowAccount,
  } = ctrl;

  const [followSearch, setFollowSearch] = useState('');
  const [supportTicketsOpen, setSupportTicketsOpen] = useState(false);
  const [createSupportTicket] = useCreateSupportTicketMutation();
  const [openTicketId, setOpenTicketId] = useState<string | null>(null);
  const { data: supportTicketsData } = useGetSupportTicketsQuery(undefined, {
    skip: settingsSection !== 'help' || !supportTicketsOpen,
  });

  const currentUsername = (userProfile.username || '').replace(/^@/, '').trim().toLowerCase();
  const trimmedFormUsername = personalForm.username.trim().replace(/^@/, '');
  const isUsernameChanged =
    trimmedFormUsername.length > 0 && trimmedFormUsername.toLowerCase() !== currentUsername;
  const debouncedRawUsername = useDebouncedValue(trimmedFormUsername, 350);
  const debouncedUsername =
    isUsernameChanged && debouncedRawUsername.length >= 3 ? debouncedRawUsername : '';

  const {
    data: usernameCheck,
    isFetching: isCheckingUsername,
    isError: isUsernameCheckError,
  } = useCheckUsernameQuery(debouncedUsername, {
    skip: settingsSection !== 'personal-info' || debouncedUsername.length < 3,
  });

  const { data: settingsContent } = useGetSettingsContentBundleQuery(undefined, {
    skip: settingsSection !== 'about' && settingsSection !== 'help',
  });

  const showUsernameStatus =
    isUsernameChanged &&
    debouncedUsername.length >= 3 &&
    debouncedUsername === trimmedFormUsername &&
    !isUsernameCheckError;
  const isUsernameAvailable = Boolean(usernameCheck?.valid && usernameCheck?.available);
  const isUsernameUnavailable =
    showUsernameStatus &&
    !isCheckingUsername &&
    usernameCheck !== undefined &&
    !isUsernameAvailable;
  const [followTab, setFollowTab] = useState('Following');
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [helpSearch, setHelpSearch] = useState('');
  const [langSearch, setLangSearch] = useState('');
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [sendTestPush, { isLoading: sendingTestPush }] = useSendTestPushNotificationMutation();
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [personalError, setPersonalError] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const [verFullName, setVerFullName] = useState('');
  const [verCategory, setVerCategory] = useState('creator');
  const [verDocType, setVerDocType] = useState('national_id');
  const [verDocUrl, setVerDocUrl] = useState('');
  const [verDocName, setVerDocName] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [followSortMode, setFollowSortMode] = useState<'default' | 'least' | 'most'>('default');
  const [friendsSubModal, setFriendsSubModal] = useState<'tags' | 'close-friends' | 'blocked' | null>(null);
  const [tagSetting, setTagSetting] = useState<'everyone' | 'following' | 'none'>('following');
  const closeFriendsCount = useCloseFriendsCount();
  const [helpTopicDetail, setHelpTopicDetail] = useState<{ title: string; desc: string } | null>(null);
  const [reportProblemOpen, setReportProblemOpen] = useState(false);
  const [reportProblemText, setReportProblemText] = useState('');
  const [aboutDocModal, setAboutDocModal] = useState<{ title: string; body: string } | null>(null);
  const [toolsSubPanel, setToolsSubPanel] = useState<'activity' | 'saved' | 'account-type' | null>(null);
  const [accountTypeChoice, setAccountTypeChoice] = useState<'personal' | 'creator' | 'business'>('creator');
  const [textSize, setTextSize] = useState<'Small' | 'Standard' | 'Large'>('Standard');
  const { t } = useAppTranslation();
  const dispatch = useAppDispatch();
  const authSession = useAppSelector((s) => s.auth);

  const activeFollowSource =
    followTab === 'Followers'
      ? ctrl.followersList
      : followTab === 'Requests'
        ? ctrl.outgoingRequestsList
        : followingList;
  const filteredFollowing = activeFollowSource
    .filter(
      (a) =>
        a.name.toLowerCase().includes(followSearch.trim().toLowerCase()) ||
        a.handle.toLowerCase().includes(followSearch.trim().toLowerCase())
    )
    .sort((a, b) => {
      if (followSortMode === 'least') return a.name.localeCompare(b.name);
      if (followSortMode === 'most') return b.name.localeCompare(a.name);
      return 0;
    });

  const filteredLanguages = languages.filter(
    (l) =>
      l.primary.toLowerCase().includes(langSearch.trim().toLowerCase()) ||
      l.secondary.toLowerCase().includes(langSearch.trim().toLowerCase())
  );

  const faqItems = [
    {
      q: 'How do I make my account private?',
      cat: 'Privacy settings',
      a: "Go to Friends & Social and turn on Private account. Only followers you approve will be able to see your posts and stories. Your current followers won't be removed.",
    },
    {
      q: 'How do I reset my password?',
      cat: 'Account access and recovery',
      a: 'Visit Password & Security inside Settings, enter your current password, choose a strong 8+ character replacement, and tap Update password.',
    },
    {
      q: 'How do I manage who can tag or mention me?',
      cat: 'Privacy and social settings',
      a: 'Open Friends & Social -> Tags and mentions to choose everyone, people you follow, or manual approval before tags appear.',
    },
    {
      q: 'How can I report content or an account?',
      cat: 'Safety and community guidelines',
      a: 'Tap the three-dot menu on any post, profile, or community and select Report. Our trust team reviews reports promptly.',
    },
    {
      q: 'Where can I download my information?',
      cat: 'Your account data',
      a: 'Go to Tools -> Download your information to request a structured archive of your profile, posts, and messages.',
    },
  ].filter(
    (f) =>
      !faqSearch.trim() ||
      f.q.toLowerCase().includes(faqSearch.trim().toLowerCase()) ||
      f.cat.toLowerCase().includes(faqSearch.trim().toLowerCase())
  );

  return {
    followSearch,
    setFollowSearch,
    supportTicketsOpen,
    setSupportTicketsOpen,
    createSupportTicket,
    openTicketId,
    setOpenTicketId,
    debouncedUsername,
    showUsernameStatus,
    isUsernameAvailable,
    isUsernameUnavailable,
    followTab,
    setFollowTab,
    faqSearch,
    setFaqSearch,
    openFaqIdx,
    setOpenFaqIdx,
    helpSearch,
    setHelpSearch,
    langSearch,
    setLangSearch,
    currentPwd,
    setCurrentPwd,
    newPwd,
    setNewPwd,
    confirmPwd,
    setConfirmPwd,
    showCurrentPwd,
    setShowCurrentPwd,
    sendTestPush,
    sendingTestPush,
    showNewPwd,
    setShowNewPwd,
    showConfirmPwd,
    setShowConfirmPwd,
    pwdError,
    setPwdError,
    personalError,
    setPersonalError,
    uploadingAvatar,
    setUploadingAvatar,
    avatarInputRef,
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
    followSortMode,
    setFollowSortMode,
    friendsSubModal,
    setFriendsSubModal,
    tagSetting,
    setTagSetting,
    closeFriendsCount,
    helpTopicDetail,
    setHelpTopicDetail,
    reportProblemOpen,
    setReportProblemOpen,
    reportProblemText,
    setReportProblemText,
    aboutDocModal,
    setAboutDocModal,
    toolsSubPanel,
    setToolsSubPanel,
    accountTypeChoice,
    setAccountTypeChoice,
    textSize,
    setTextSize,
    dispatch,
    authSession,
    filteredFollowing,
    filteredLanguages,
    faqItems,
    settingsSection,
    setSettingsSection,
    personalForm,
    setPersonalForm,
    userProfile,
    savedNotice,
    showSaved,
    toggles,
    toggleSetting,
    languages,
    selectedLanguage,
    setSelectedLanguage,
    followingList,
    toggleFollowAccount,
    supportTicketsData,
    usernameCheck,
    isCheckingUsername,
    settingsContent,
    t,
    ctrl,
    isDark,
    onToggleTheme,
    onOpenProfile,
  };
}

export type SettingsPanelState = ReturnType<typeof useSettingsPanelState>;
