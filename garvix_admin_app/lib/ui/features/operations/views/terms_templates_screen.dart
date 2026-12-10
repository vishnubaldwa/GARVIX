import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../data/repositories/erp_repository.dart';
import '../../../../domain/models/auth_user.dart';
import '../../../../domain/models/erp_models.dart';
import '../../../core/theme/apple_theme.dart';
import '../../../core/widgets/apple_card.dart';
import '../../../core/widgets/empty_state.dart';

class TermsTemplatesScreen extends StatefulWidget {
  const TermsTemplatesScreen({
    super.key,
    required this.erpRepository,
    required this.user,
  });

  final ErpRepository erpRepository;
  final AuthUser user;

  @override
  State<TermsTemplatesScreen> createState() => _TermsTemplatesScreenState();
}

class _TermsTemplatesScreenState extends State<TermsTemplatesScreen> {
  List<TermsTemplateItem> _templates = const [];
  String _category = 'ALL';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await widget.erpRepository.fetchTermsTemplates();
      if (mounted) setState(() => _templates = list);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _showFormSheet({TermsTemplateItem? existing}) async {
    final isEdit = existing != null;
    final titleCtrl = TextEditingController(text: existing?.title ?? '');
    final contentCtrl = TextEditingController(
      text: existing?.content ??
          '1. Payment Terms: 50% advance upon approval, 50% prior to live deployment.\n'
              '2. Taxes & GST: GST @ 18% extra as applicable.\n'
              '3. Jurisdiction: Subject to Haryana Jurisdiction.',
    );
    String category = existing?.category ?? 'DEVELOPMENT';
    bool isDefault = existing?.isDefault ?? false;
    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            16,
            20,
            MediaQuery.of(ctx).viewInsets.bottom + 24,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: AppleColors.border,
                      borderRadius: BorderRadius.circular(99),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  isEdit ? 'Edit Terms Template' : 'New Terms Template',
                  style: const TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Template Name *',
                    hintText: 'e.g. Website + Admin Panel Development',
                  ),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: category,
                  decoration: const InputDecoration(labelText: 'Category'),
                  items: const [
                    DropdownMenuItem(
                      value: 'DEVELOPMENT',
                      child: Text('New Development'),
                    ),
                    DropdownMenuItem(
                      value: 'MODIFICATION',
                      child: Text('Modifications & Upgrades'),
                    ),
                    DropdownMenuItem(
                      value: 'HARDWARE_GENERAL',
                      child: Text('Hardware, AMC & General'),
                    ),
                  ],
                  onChanged: (v) {
                    if (v != null) setModalState(() => category = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: contentCtrl,
                  maxLines: 8,
                  decoration: const InputDecoration(
                    labelText: 'Terms & Conditions Text *',
                    alignLabelWithHint: true,
                  ),
                ),
                const SizedBox(height: 6),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: const Text(
                    'Set as default for new Quotes & Invoices',
                    style: TextStyle(fontSize: 13),
                  ),
                  value: isDefault,
                  onChanged: (v) => setModalState(() => isDefault = v),
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (titleCtrl.text.trim().isEmpty ||
                              contentCtrl.text.trim().isEmpty) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Name and Terms content required.'),
                              ),
                            );
                            return;
                          }
                          setModalState(() => saving = true);
                          try {
                            if (isEdit) {
                              await widget.erpRepository.updateTermsTemplate(
                                id: existing.id,
                                title: titleCtrl.text.trim(),
                                category: category,
                                content: contentCtrl.text.trim(),
                                isDefault: isDefault,
                              );
                            } else {
                              await widget.erpRepository.createTermsTemplate(
                                title: titleCtrl.text.trim(),
                                category: category,
                                content: contentCtrl.text.trim(),
                                isDefault: isDefault,
                              );
                            }
                            if (ctx.mounted) Navigator.pop(ctx);
                            await _load();
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    isEdit
                                        ? 'Template updated!'
                                        : 'Template added!',
                                  ),
                                ),
                              );
                            }
                          } catch (e) {
                            setModalState(() => saving = false);
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(e.toString())),
                              );
                            }
                          }
                        },
                  child: saving
                      ? const SizedBox(
                          height: 18,
                          width: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : Text(isEdit ? 'Save Changes' : 'Create Template'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final visible = _templates.where((t) {
      if (_category == 'ALL') return true;
      return t.category == _category;
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Terms & Conditions'),
            Text(
              '${_templates.length} saved templates • 1-tap auto-fill',
              style: const TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w500,
                color: AppleColors.inkMuted,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh_rounded)),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showFormSheet(),
        backgroundColor: AppleColors.blue,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text('New Template'),
      ),
      body: _loading && _templates.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : _error != null && _templates.isEmpty
              ? AppleEmptyState(
                  icon: Icons.error_outline_rounded,
                  title: 'Could not load templates',
                  subtitle: _error!,
                  actionLabel: 'Retry',
                  onAction: _load,
                )
              : Column(
                  children: [
                    SizedBox(
                      height: 46,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 4,
                        ),
                        children: [
                          for (final item in const [
                            ('ALL', 'All'),
                            ('DEVELOPMENT', 'New Dev'),
                            ('MODIFICATION', 'Modifications'),
                            ('HARDWARE_GENERAL', 'Hardware / General'),
                          ])
                            Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: ChoiceChip(
                                label: Text(item.$2),
                                selected: _category == item.$1,
                                onSelected: (_) =>
                                    setState(() => _category = item.$1),
                                selectedColor: AppleColors.inkPrimary,
                                labelStyle: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: _category == item.$1
                                      ? Colors.white
                                      : AppleColors.inkPrimary,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    Expanded(
                      child: RefreshIndicator(
                        onRefresh: _load,
                        child: ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 8, 16, 92),
                          itemCount: visible.length,
                          separatorBuilder: (_, _) =>
                              const SizedBox(height: 10),
                          itemBuilder: (_, idx) {
                            final t = visible[idx];
                            return AppleCard(
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          t.title,
                                          style: const TextStyle(
                                            fontSize: 15,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                      if (t.isDefault)
                                        const AppleBadge(
                                          label: 'DEFAULT',
                                          background: AppleColors.greenSoft,
                                          foreground: AppleColors.green,
                                        )
                                      else
                                        AppleBadge(
                                          label: t.categoryLabel,
                                          background: AppleColors.blueSoft,
                                          foreground: AppleColors.blue,
                                        ),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    t.content,
                                    maxLines: 4,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      height: 1.4,
                                      color: AppleColors.inkSecondary,
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  Row(
                                    children: [
                                      OutlinedButton.icon(
                                        onPressed: () {
                                          Clipboard.setData(
                                            ClipboardData(text: t.content),
                                          );
                                          ScaffoldMessenger.of(context)
                                              .showSnackBar(
                                            SnackBar(
                                              content: Text(
                                                'Copied "${t.title}"!',
                                              ),
                                            ),
                                          );
                                        },
                                        icon: const Icon(
                                          Icons.copy_rounded,
                                          size: 15,
                                        ),
                                        label: const Text('Copy'),
                                      ),
                                      const SizedBox(width: 8),
                                      FilledButton.tonalIcon(
                                        onPressed: () =>
                                            _showFormSheet(existing: t),
                                        icon: const Icon(
                                          Icons.edit_outlined,
                                          size: 15,
                                        ),
                                        label: const Text('Edit'),
                                      ),
                                      const Spacer(),
                                      if (widget.user.isFullAdmin)
                                        IconButton(
                                          tooltip: 'Delete (Super Admin)',
                                          icon: const Icon(
                                            Icons.delete_outline_rounded,
                                            size: 19,
                                            color: AppleColors.red,
                                          ),
                                          onPressed: () =>
                                              confirmSuperAdminDelete(
                                            context,
                                            label: 'template "${t.title}"',
                                            onDelete: () async {
                                              await widget.erpRepository
                                                  .deleteTermsTemplate(t.id);
                                              await _load();
                                            },
                                          ),
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      ),
                    ),
                  ],
                ),
    );
  }
}
