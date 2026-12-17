alter table public.user_settings
  drop constraint if exists user_settings_graphics_quality_check;

alter table public.user_settings
  add constraint user_settings_graphics_quality_check
  check (graphics_quality in ('low', 'medium', 'high', 'ultra'));
