export type SupportedLocale = 'en' | 'pt' | 'es';
export type ThemeMode = 'dark' | 'light' | 'graphite' | 'system';
export type BackgroundStyle = 'grid' | 'dots' | 'aurora' | 'minimal' | 'wallpaper';
export type SeasonalEffect = 'none' | 'snow' | 'christmas';
export type CommandMode = 'both' | 'slash' | 'prefix';
export type PanelRenderMode = 'v2' | 'embed' | 'content';
export type TriggerKind = 'buttons' | 'select';
export type TicketDeliveryMode = 'thread' | 'category';
export type ButtonStyleKind = 'primary' | 'secondary' | 'success' | 'danger' | 'link';
export type ContentButtonPlacement = 'side' | 'below';

export type ModalFieldKind =
  | 'text_input'
  | 'string_select'
  | 'user_select'
  | 'role_select'
  | 'channel_select'
  | 'mentionable_select'
  | 'radio_group'
  | 'checkbox_group'
  | 'checkbox'
  | 'file_upload'
  | 'text_display';

export interface ModalChoiceOption {
  id: string;
  label: string;
  value: string;
  description?: string;
  emoji?: string;
  isDefault?: boolean;
}

export interface ModalFieldConfig {
  id: string;
  kind: ModalFieldKind;
  label: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  textStyle?: 'short' | 'paragraph';
  minLength?: number;
  maxLength?: number;
  defaultValue?: string;
  minValues?: number;
  maxValues?: number;
  defaultChecked?: boolean;
  content?: string;
  options?: ModalChoiceOption[];
}

export type StaffActionKey =
  | 'addMember'
  | 'removeMember'
  | 'notifyUser'
  | 'renameTicket'
  | 'unclaimTicket'
  | 'downloadHtml';

export interface StaffActionItemConfig {
  enabled: boolean;
  label: string;
  description?: string;
  emoji?: string;
  style: ButtonStyleKind;
  row?: number;
}

export interface StaffPanelVisualConfig {
  title: string;
  description: string;
  accentColor: string;
  displayMode: 'buttons' | 'select' | 'sections';
  selectPlaceholder: string;
  actionOrder: StaffActionKey[];
  items: Record<StaffActionKey, StaffActionItemConfig>;
}

export interface DefaultEmojiPack {
  ticket?: string;
  claim?: string;
  close?: string;
  reopen?: string;
  deleteTicket?: string;
  staffPanel?: string;
  addMember?: string;
  removeMember?: string;
  notifyUser?: string;
  renameTicket?: string;
  unclaimTicket?: string;
  downloadHtml?: string;
  goToTicket?: string;
  viewTranscript?: string;
}

export interface PlanLimits {
  maxPanels: number;
  maxContainersPerMessage: number;
  maxEmbedsPerMessage: number;
  maxSelectOptions: number;
  maxButtonsPerPanel: number;
  maxOpenTicketsPerUser: number;
  saveCooldownSeconds: number;
  transcriptRetentionHours: number;
  allowComponentsV2: boolean;
  allowCategoryMode: boolean;
  allowTranscripts: boolean;
  allowCustomPrefix: boolean;
  allowCustomMessages: boolean;
}

export interface MessageEmbedField {
  id: string;
  name: string;
  value: string;
  inline?: boolean;
}

export interface MessageEmbedBlock {
  id: string;
  title: string;
  url?: string;
  description: string;
  color: string;
  authorName?: string;
  authorIconUrl?: string;
  authorUrl?: string;
  footer?: string;
  footerIconUrl?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  timestamp?: boolean;
  fields?: MessageEmbedField[];
}

export type TicketControlActionType =
  | 'claim'
  | 'close'
  | 'close_instant'
  | 'reopen'
  | 'delete_ticket'
  | 'staff_panel'
  | 'transcript_local'
  | 'link_ticket'
  | 'link_transcript';

export interface MessageV2ActionButton {
  id: string;
  action: TicketControlActionType;
  label: string;
  emoji?: string;
  style: ButtonStyleKind;
  url?: string;
  disabled?: boolean;
}

export interface MessageV2ActionSelectOption {
  id: string;
  action: TicketControlActionType;
  label: string;
  description?: string;
  emoji?: string;
  isDefault?: boolean;
}

export interface V2FileBlock {
  id: string;
  kind: 'file';
  fileName: string;
  fileUrl: string;
  spoiler?: boolean;
}

export interface MessageV2ActionRowBlock {
  id: string;
  kind: 'action_row';
  triggerKind: 'buttons' | 'select';
  placeholder?: string;
  minValues?: number;
  maxValues?: number;
  disabled?: boolean;
  buttons: MessageV2ActionButton[];
  selectOptions: MessageV2ActionSelectOption[];
}

export interface MessageV2SectionBlock {
  id: string;
  kind: 'section';
  texts: string[];
  thumbnailUrl?: string;
  thumbnailSpoiler?: boolean;
  thumbnailDescription?: string;
  accessoryType?: 'none' | 'thumbnail' | 'button';
  buttonAction?: TicketControlActionType;
  buttonLabel?: string;
  buttonEmoji?: string;
  buttonStyle?: ButtonStyleKind;
  buttonUrl?: string;
  buttonDisabled?: boolean;
}

export type MessageV2ChildBlock =
  | V2TextBlock
  | V2SeparatorBlock
  | V2MediaBlock
  | V2FileBlock
  | MessageV2SectionBlock
  | MessageV2ActionRowBlock;

export interface MessageV2ContainerBlock {
  id: string;
  kind: 'container';
  accentColor: string;
  useAccentColor?: boolean;
  spoiler?: boolean;
  children: MessageV2ChildBlock[];
}

export type MessageV2TopBlock = MessageV2ContainerBlock | MessageV2ChildBlock;

export interface TicketMessageTemplate {
  mode: 'v2' | 'embed' | 'content';
  accentColor: string;
  title: string;
  body: string;
  footer?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  buttonLabel?: string;
  v2Blocks?: MessageV2TopBlock[];
  embeds?: MessageEmbedBlock[];
  actionRows?: MessageV2ActionRowBlock[];
}

export interface TicketActionButtonConfig {
  enabled: boolean;
  label: string;
  emoji?: string;
  style: ButtonStyleKind;
  row?: number;
}

export interface TicketControlsConfig {
  claim: TicketActionButtonConfig;
  close: TicketActionButtonConfig;
  staffPanel: TicketActionButtonConfig;
  reopen?: TicketActionButtonConfig;
  deleteTicket?: TicketActionButtonConfig;
  buttonOrder?: Array<'claim' | 'close' | 'staffPanel'>;
  closeBehavior?: 'instant' | 'soft';
  renameOnClose?: boolean;
  notifyOpenerOnClaim?: boolean;
  notifyOpenerOnReopen?: boolean;
  controlsDisplayMode?: 'buttons' | 'select';
  controlsSelectPlaceholder?: string;
  staffPanelConfig?: Partial<StaffPanelVisualConfig>;
  defaultEmojis?: Partial<DefaultEmojiPack>;
  requireCloseConfirm?: boolean;
  requireCloseReason?: boolean;
  staffOnlyClose?: boolean;
  lockToClaimer?: boolean;
  pingStaffOnOpen?: boolean;
  enableRating?: boolean;
  ticketNamePattern?: string;
  defaultModalEnabled?: boolean;
  defaultModalTitle?: string;
  defaultModalFields?: ModalFieldConfig[];
  staffPanelMode: 'button' | 'select';
  staffActions: {
    addMember: boolean;
    removeMember: boolean;
    notifyUser: boolean;
    renameTicket?: boolean;
    unclaimTicket?: boolean;
    downloadHtml: boolean;
  };
}

export interface TicketMessagesConfig {
  openedReply: TicketMessageTemplate;
  welcome: TicketMessageTemplate;
  claimed: TicketMessageTemplate;
  closing: TicketMessageTemplate;
  closedDmEnabled: boolean;
  closedDm: TicketMessageTemplate;
  limitReached: TicketMessageTemplate;
  createFailed: TicketMessageTemplate;
  transcriptLog: TicketMessageTemplate;
  ticketClosed?: TicketMessageTemplate;
  reopened?: TicketMessageTemplate;
  staffNotify?: TicketMessageTemplate;
  memberAdded?: TicketMessageTemplate;
  memberRemoved?: TicketMessageTemplate;
}

export interface PlanDocument {
  slug: 'free' | 'plus' | 'ultra';
  name: string;
  priceMonthly: number;
  badgeColor: string;
  limits: PlanLimits;
}

export interface UserDocument {
  discordId: string;
  username: string;
  globalName?: string;
  email?: string;
  avatarUrl?: string;
  locale?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface GuildDocument {
  guildId: string;
  ownerId: string;
  name: string;
  iconUrl?: string;
  prefix: string;
  commandMode: CommandMode;
  defaultLocale: SupportedLocale;
  autoLocale: boolean;
  defaultDeliveryMode: TicketDeliveryMode;
  defaultCategoryId?: string;
  defaultLogChannelId?: string;
  planSlug: 'free' | 'plus' | 'ultra';
  planExpiresAt?: string | Date | null;
  limitOverrides?: Partial<PlanLimits>;
  lastSavedAt?: string | Date;
  staffRoleIds: string[];
  staffUserIds: string[];
  autoAddRoleIds: string[];
  autoAddUserIds: string[];
  excludeAutoAddUserIds: string[];
  ticketMessages?: Partial<TicketMessagesConfig>;
  ticketControls?: Partial<TicketControlsConfig>;
  updatedAt?: string | Date;
}

export interface TicketButtonOption {
  id: string;
  categoryKey: string;
  label: string;
  emoji?: string;
  style: ButtonStyleKind;
  url?: string;
  disabled?: boolean;
}

export interface TicketSelectOption {
  id: string;
  categoryKey: string;
  label: string;
  description?: string;
  emoji?: string;
  isDefault?: boolean;
}

export interface TicketCategory {
  key: string;
  label: string;
  description: string;
  welcomeTitle: string;
  welcomeMessage: string;
  ticketNamePattern?: string;
  deliveryMode?: 'inherit' | TicketDeliveryMode;
  categoryId?: string;
  parentChannelId?: string;
  logChannelId?: string;
  staffRoleIds?: string[];
  autoAddRoleIds?: string[];
  autoAddUserIds?: string[];
  excludeAutoAddUserIds?: string[];
  pingStaffOnOpen?: boolean;
  modalMode?: 'inherit' | 'custom' | 'disabled';
  modalEnabled?: boolean;
  modalTitle?: string;
  modalFields?: ModalFieldConfig[];
  useCustomControls?: boolean;
  ticketControls?: Partial<TicketControlsConfig>;
  useCustomMessages?: boolean;
  ticketMessages?: Partial<TicketMessagesConfig>;
  useCustomWelcome?: boolean;
  welcomeTemplate?: TicketMessageTemplate;
}

export interface V2SectionBlock {
  id: string;
  kind: 'section';
  texts: string[];
  accessoryType: 'thumbnail' | 'button';
  thumbnailUrl?: string;
  thumbnailSpoiler?: boolean;
  thumbnailDescription?: string;
  buttonLabel?: string;
  buttonEmoji?: string;
  buttonStyle?: ButtonStyleKind;
  buttonCategoryKey?: string;
  buttonUrl?: string;
  buttonDisabled?: boolean;
}

export interface V2TextBlock {
  id: string;
  kind: 'text';
  content: string;
}

export interface V2SeparatorBlock {
  id: string;
  kind: 'separator';
  divider: boolean;
  spacing: 'small' | 'large';
}

export interface V2MediaItem {
  url: string;
  description?: string;
  spoiler?: boolean;
}

export interface V2MediaBlock {
  id: string;
  kind: 'media';
  urls: string[];
  items?: V2MediaItem[];
}

export interface V2ActionRowBlock {
  id: string;
  kind: 'action_row';
  triggerKind: TriggerKind;
  placeholder?: string;
  minValues?: number;
  maxValues?: number;
  disabled?: boolean;
  buttons: TicketButtonOption[];
  selectOptions: TicketSelectOption[];
}

export type V2ChildBlock =
  | V2TextBlock
  | V2SectionBlock
  | V2SeparatorBlock
  | V2MediaBlock
  | V2FileBlock
  | V2ActionRowBlock;

export interface V2ContainerBlock {
  id: string;
  kind: 'container';
  accentColor: string;
  useAccentColor?: boolean;
  spoiler: boolean;
  children: V2ChildBlock[];
}

export type V2TopBlock = V2ContainerBlock | V2ChildBlock;

export interface EmbedDraft {
  id: string;
  title: string;
  url?: string;
  description: string;
  color: string;
  authorName?: string;
  authorIconUrl?: string;
  authorUrl?: string;
  footer?: string;
  footerIconUrl?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  timestamp?: boolean;
  fields?: MessageEmbedField[];
}

export interface TicketPanelDocument {
  panelId: string;
  guildId: string;
  ownerDiscordId: string;
  name: string;
  channelId?: string;
  messageId?: string;
  renderMode: PanelRenderMode;
  triggerKind: TriggerKind;
  contentText: string;
  contentButtonPlacement: ContentButtonPlacement;
  contentButtonLabel: string;
  contentButtonEmoji?: string;
  contentButtonStyle: ButtonStyleKind;
  contentButtons: TicketButtonOption[];
  contentSelectPlaceholder: string;
  contentSelectOptions: TicketSelectOption[];
  embeds: EmbedDraft[];
  v2Blocks: V2TopBlock[];
  legacyActionRows?: V2ActionRowBlock[];
  deliveryMode: TicketDeliveryMode;
  categoryId?: string;
  parentChannelId?: string;
  logChannelId?: string;
  staffRoleIds: string[];
  staffUserIds: string[];
  autoAddRoleIds: string[];
  autoAddUserIds: string[];
  excludeAutoAddUserIds: string[];
  categories: TicketCategory[];
  useCustomControls?: boolean;
  ticketControls?: Partial<TicketControlsConfig>;
  useCustomMessages?: boolean;
  ticketMessages?: Partial<TicketMessagesConfig>;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface TicketDocument {
  ticketId: string;
  guildId: string;
  panelId: string;
  channelId: string;
  deliveryMode: TicketDeliveryMode;
  openerId: string;
  categoryKey: string;
  claimedById?: string;
  status: 'open' | 'locked' | 'closed';
  rating?: number;
  closeReason?: string;
  welcomeMessageId?: string;
  transcriptId?: string;
  createdAt: string | Date;
  closedAt?: string | Date;
}

export interface TranscriptParticipant {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  isBot: boolean;
  messageCount: number;
}

export interface TranscriptAttachment {
  name: string;
  url: string;
  contentType?: string;
}

export interface TranscriptMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  isBot: boolean;
  content: string;
  attachments: Array<string | TranscriptAttachment>;
  createdAt: string | Date;
}

export interface TranscriptDocument {
  transcriptId: string;
  guildId: string;
  guildName: string;
  guildIconUrl?: string;
  ticketId: string;
  channelName: string;
  categoryKey: string;
  openerId: string;
  openerName: string;
  closedById: string;
  closedByName: string;
  participants?: TranscriptParticipant[];
  messages: TranscriptMessage[];
  retentionHours: number;
  createdAt: string | Date;
  expiresAt: string | Date | null;
}

export interface MediaAssetDocument {
  assetId: string;
  guildId: string;
  panelId: string;
  mime: string;
  data: string;
  createdAt: string | Date;
}

export interface GiftCodeRedemption {
  userId: string;
  username: string;
  guildId: string;
  guildName: string;
  redeemedAt: string | Date;
}

export interface GiftCodeDocument {
  code: string;
  planSlug: 'plus' | 'ultra';
  durationDays: number;
  maxUses: number;
  uses: number;
  active: boolean;
  createdBy: string;
  createdAt: string | Date;
  redemptions: GiftCodeRedemption[];
}

export type AuditEventType =
  | 'ticket_opened'
  | 'ticket_claimed'
  | 'ticket_closed'
  | 'ticket_member_added'
  | 'ticket_member_removed'
  | 'panel_created'
  | 'panel_updated'
  | 'panel_deployed'
  | 'panel_deleted'
  | 'prefix_changed'
  | 'mode_changed'
  | 'language_changed'
  | 'settings_updated'
  | 'plan_redeemed';

export interface AuditEventDocument {
  eventId: string;
  guildId: string;
  type: AuditEventType;
  actorId: string;
  actorName: string;
  summary: string;
  createdAt: string | Date;
}

export interface AdminDocument {
  discordId: string;
  username?: string;
  avatarUrl?: string;
  role: 'root' | 'admin';
  addedBy?: string;
  createdAt?: string | Date;
}

export interface BotCommandInfo {
  name: string;
  category: 'tickets' | 'config' | 'utility';
  slashUsage: string;
  prefixUsage: string;
  permission: 'everyone' | 'staff' | 'admin';
  descriptionKey: string;
}

export interface ManageableGuildSummary {
  guildId: string;
  name: string;
  iconUrl?: string;
  botPresent: boolean;
  owner: boolean;
  planSlug: 'free' | 'plus' | 'ultra';
}

export interface GuildEmojiResource {
  id: string;
  name: string;
  animated: boolean;
  url: string;
}

export interface GuildRoleResource {
  id: string;
  name: string;
  color: number;
  colorHex: string;
  iconUrl?: string;
  unicodeEmoji?: string;
}

export interface GuildMemberResource {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  colorHex: string;
}

export interface GuildResources {
  channels: Array<{ id: string; name: string; type: number; parentId?: string }>;
  categories: Array<{ id: string; name: string }>;
  roles: GuildRoleResource[];
  members: GuildMemberResource[];
  emojis: GuildEmojiResource[];
}

export interface BootstrapPayload {
  authenticated: boolean;
  oauthConfigured: boolean;
  dbOnline: boolean;
  isAdmin: boolean;
  isRoot: boolean;
  user: UserDocument | null;
  plans: PlanDocument[];
  guilds: ManageableGuildSummary[];
  botEmojis?: GuildEmojiResource[];
  commands: BotCommandInfo[];
  botInviteUrl: string;
  supportServerUrl: string;
}
