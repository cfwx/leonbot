import {
  ChannelSelectMenuBuilder,
  CheckboxBuilder,
  CheckboxGroupBuilder,
  CheckboxGroupOptionBuilder,
  LabelBuilder,
  MentionableSelectMenuBuilder,
  ModalBuilder,
  type ModalSubmitInteraction,
  RadioGroupBuilder,
  RadioGroupOptionBuilder,
  RoleSelectMenuBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder,
  FileUploadBuilder,
} from 'discord.js';
import type { ModalChoiceOption, ModalFieldConfig } from '../types/domain.js';
import { EmojiHelper } from './EmojiHelper.js';

export interface ExtractedModalAnswers {
  summaryMarkdown: string;
  vars: Record<string, string>;
  attachments: string[];
}

export class ModalBuilderService {
  private readonly emojiHelper = new EmojiHelper();

  private normalizeChoiceOptions(raw?: ModalChoiceOption[]): ModalChoiceOption[] {
    if (!Array.isArray(raw) || raw.length === 0) {
      return [
        { id: 'opt_1', label: 'Option 1', value: 'option_1' },
        { id: 'opt_2', label: 'Option 2', value: 'option_2' },
      ];
    }
    return raw;
  }

  buildCategoryModal(
    panelId: string,
    categoryKey: string,
    title: string,
    fields: ModalFieldConfig[]
  ): ModalBuilder {
    const modal = new ModalBuilder()
      .setCustomId(`leon_ticket:modal:${panelId}:${categoryKey}`)
      .setTitle((title || 'Ticket Information').slice(0, 45));

    for (const field of fields.slice(0, 5)) {
      const customId = `f_${field.id}`.slice(0, 100);

      if (field.kind === 'text_display') {
        modal.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            (field.content || field.label || 'Fill out this form before opening your ticket.').slice(0, 4000)
          )
        );
        continue;
      }

      const labelBuilder = new LabelBuilder().setLabel((field.label || 'Field').slice(0, 45));
      if (field.description) {
        labelBuilder.setDescription(field.description.slice(0, 100));
      }

      if (field.kind === 'text_input') {
        const input = new TextInputBuilder()
          .setCustomId(customId)
          .setStyle(field.textStyle === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
          .setRequired(field.required !== false);
        if (field.placeholder) input.setPlaceholder(field.placeholder.slice(0, 100));
        if (field.defaultValue) input.setValue(field.defaultValue.slice(0, 4000));
        if (typeof field.minLength === 'number' && field.minLength >= 0) {
          input.setMinLength(Math.min(4000, field.minLength));
        }
        if (typeof field.maxLength === 'number' && field.maxLength > 0) {
          input.setMaxLength(Math.min(4000, field.maxLength));
        }
        labelBuilder.setTextInputComponent(input);
      } else if (field.kind === 'string_select') {
        const opts = this.normalizeChoiceOptions(field.options).slice(0, 25);
        const select = new StringSelectMenuBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setMinValues(Math.max(1, Math.min(25, field.minValues ?? 1)))
          .setMaxValues(Math.max(1, Math.min(opts.length, field.maxValues ?? 1)));
        if (field.placeholder) select.setPlaceholder(field.placeholder.slice(0, 150));
        for (const o of opts) {
          const optBuilder = new StringSelectMenuOptionBuilder()
            .setLabel((o.label || 'Option').slice(0, 100))
            .setValue((o.value || o.id).slice(0, 100))
            .setDefault(Boolean(o.isDefault));
          if (o.description) optBuilder.setDescription(o.description.slice(0, 100));
          const emoji = this.emojiHelper.parse(o.emoji);
          if (emoji) optBuilder.setEmoji(emoji);
          select.addOptions(optBuilder);
        }
        labelBuilder.setStringSelectMenuComponent(select);
      } else if (field.kind === 'user_select') {
        const select = new UserSelectMenuBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setMinValues(Math.max(1, Math.min(25, field.minValues ?? 1)))
          .setMaxValues(Math.max(1, Math.min(25, field.maxValues ?? 1)));
        if (field.placeholder) select.setPlaceholder(field.placeholder.slice(0, 150));
        labelBuilder.setUserSelectMenuComponent(select);
      } else if (field.kind === 'role_select') {
        const select = new RoleSelectMenuBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setMinValues(Math.max(1, Math.min(25, field.minValues ?? 1)))
          .setMaxValues(Math.max(1, Math.min(25, field.maxValues ?? 1)));
        if (field.placeholder) select.setPlaceholder(field.placeholder.slice(0, 150));
        labelBuilder.setRoleSelectMenuComponent(select);
      } else if (field.kind === 'channel_select') {
        const select = new ChannelSelectMenuBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setMinValues(Math.max(1, Math.min(25, field.minValues ?? 1)))
          .setMaxValues(Math.max(1, Math.min(25, field.maxValues ?? 1)));
        if (field.placeholder) select.setPlaceholder(field.placeholder.slice(0, 150));
        labelBuilder.setChannelSelectMenuComponent(select);
      } else if (field.kind === 'mentionable_select') {
        const select = new MentionableSelectMenuBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setMinValues(Math.max(1, Math.min(25, field.minValues ?? 1)))
          .setMaxValues(Math.max(1, Math.min(25, field.maxValues ?? 1)));
        if (field.placeholder) select.setPlaceholder(field.placeholder.slice(0, 150));
        labelBuilder.setMentionableSelectMenuComponent(select);
      } else if (field.kind === 'radio_group') {
        const opts = this.normalizeChoiceOptions(field.options).slice(0, 10);
        const radio = new RadioGroupBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setOptions(
            opts.map((o) => {
              const builder = new RadioGroupOptionBuilder()
                .setLabel((o.label || 'Choice').slice(0, 100))
                .setValue((o.value || o.id).slice(0, 100))
                .setDefault(Boolean(o.isDefault));
              if (o.description) builder.setDescription(o.description.slice(0, 100));
              return builder;
            })
          );
        labelBuilder.setRadioGroupComponent(radio);
      } else if (field.kind === 'checkbox_group') {
        const opts = this.normalizeChoiceOptions(field.options).slice(0, 10);
        const group = new CheckboxGroupBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setMinValues(Math.max(0, Math.min(opts.length, field.minValues ?? 0)))
          .setMaxValues(Math.max(1, Math.min(opts.length, field.maxValues ?? opts.length)))
          .setOptions(
            opts.map((o) => {
              const builder = new CheckboxGroupOptionBuilder()
                .setLabel((o.label || 'Choice').slice(0, 100))
                .setValue((o.value || o.id).slice(0, 100))
                .setDefault(Boolean(o.isDefault));
              if (o.description) builder.setDescription(o.description.slice(0, 100));
              return builder;
            })
          );
        labelBuilder.setCheckboxGroupComponent(group);
      } else if (field.kind === 'checkbox') {
        labelBuilder.setCheckboxComponent(
          new CheckboxBuilder().setCustomId(customId).setDefault(Boolean(field.defaultChecked))
        );
      } else if (field.kind === 'file_upload') {
        const upload = new FileUploadBuilder()
          .setCustomId(customId)
          .setRequired(Boolean(field.required))
          .setMinValues(Math.max(1, Math.min(10, field.minValues ?? 1)))
          .setMaxValues(Math.max(1, Math.min(10, field.maxValues ?? 3)));
        labelBuilder.setFileUploadComponent(upload);
      }

      modal.addLabelComponents(labelBuilder);
    }

    return modal;
  }

  extractAnswers(
    interaction: ModalSubmitInteraction,
    fields: ModalFieldConfig[]
  ): ExtractedModalAnswers {
    const lines: string[] = [];
    const vars: Record<string, string> = {};
    const attachments: string[] = [];
    let index = 0;

    for (const field of fields.slice(0, 5)) {
      if (field.kind === 'text_display') continue;
      index += 1;
      const customId = `f_${field.id}`.slice(0, 100);
      let displayVal = '-';

      try {
        if (field.kind === 'text_input') {
          displayVal = interaction.fields.getTextInputValue(customId).trim() || '-';
        } else if (field.kind === 'string_select') {
          const vals = interaction.fields.getStringSelectValues(customId);
          displayVal = vals.length > 0 ? vals.join(', ') : '-';
        } else if (field.kind === 'user_select') {
          const users = interaction.fields.getSelectedUsers(customId);
          displayVal =
            users && users.size > 0
              ? users.map((u) => `<@${u.id}>`).join(', ')
              : '-';
        } else if (field.kind === 'role_select') {
          const roles = interaction.fields.getSelectedRoles(customId);
          displayVal =
            roles && roles.size > 0
              ? roles
                  .map((r) => (r ? `<@&${r.id}>` : ''))
                  .filter(Boolean)
                  .join(', ')
              : '-';
        } else if (field.kind === 'channel_select') {
          const channels = interaction.fields.getSelectedChannels(customId);
          displayVal =
            channels && channels.size > 0
              ? channels.map((c) => `<#${c.id}>`).join(', ')
              : '-';
        } else if (field.kind === 'mentionable_select') {
          const ment = interaction.fields.getSelectedMentionables(customId);
          const parts: string[] = [];
          ment?.users.forEach((u) => parts.push(`<@${u.id}>`));
          ment?.roles.forEach((r) => {
            if (r) parts.push(`<@&${r.id}>`);
          });
          displayVal = parts.length > 0 ? parts.join(', ') : '-';
        } else if (field.kind === 'radio_group') {
          displayVal = interaction.fields.getRadioGroup(customId) || '-';
        } else if (field.kind === 'checkbox_group') {
          const vals = interaction.fields.getCheckboxGroup(customId);
          displayVal = vals.length > 0 ? vals.join(', ') : '-';
        } else if (field.kind === 'checkbox') {
          displayVal = interaction.fields.getCheckbox(customId) ? 'Yes' : 'No';
        } else if (field.kind === 'file_upload') {
          const files = interaction.fields.getUploadedFiles(customId);
          if (files && files.size > 0) {
            const urls = files.map((f) => f.url);
            attachments.push(...urls);
            displayVal = files.map((f) => `[${f.name}](${f.url})`).join(', ');
          }
        }
      } catch {
        displayVal = '-';
      }

      lines.push(`**${field.label}:** ${displayVal}`);
      vars[`form.${index}`] = displayVal;
    }

    const summaryMarkdown = lines.join('\n');
    vars['form.answers'] = summaryMarkdown || '-';
    return { summaryMarkdown, vars, attachments };
  }

  buildRenameModal(ticketId: string, title: string, label: string, currentName: string): ModalBuilder {
    return new ModalBuilder()
      .setCustomId(`leon_ticket:rename_modal:${ticketId}`)
      .setTitle(title.slice(0, 45))
      .addLabelComponents(
        new LabelBuilder()
          .setLabel(label.slice(0, 45))
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId('new_name')
              .setStyle(TextInputStyle.Short)
              .setMinLength(2)
              .setMaxLength(90)
              .setValue(currentName.slice(0, 90))
              .setRequired(true)
          )
      );
  }

  buildCloseReasonModal(ticketId: string, title: string, label: string): ModalBuilder {
    return new ModalBuilder()
      .setCustomId(`leon_ticket:close_reason:${ticketId}`)
      .setTitle(title.slice(0, 45))
      .addLabelComponents(
        new LabelBuilder()
          .setLabel(label.slice(0, 45))
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId('reason')
              .setStyle(TextInputStyle.Paragraph)
              .setMinLength(2)
              .setMaxLength(500)
              .setRequired(true)
          )
      );
  }
}