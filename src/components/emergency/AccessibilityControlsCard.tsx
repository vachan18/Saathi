import { Accessibility } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { SwitchField } from '@/components/ui/FormField';
import type { AccessibilityPreferences } from '@/types/emergency';

export interface AccessibilityControlsCardProps {
  readonly preferences: AccessibilityPreferences;
  readonly onChange: (next: AccessibilityPreferences) => void;
}

export function AccessibilityControlsCard({
  preferences,
  onChange,
}: AccessibilityControlsCardProps) {
  return (
    <Card
      role="region"
      aria-label="Accessibility Controls"
      className="space-y-3"
    >
      <div className="flex items-center gap-2">
        <Accessibility className="h-5 w-5 text-navy" aria-hidden="true" />
        <h2 className="text-base font-semibold text-navy">
          Accessibility Preferences
        </h2>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <SwitchField
          label="Large Text"
          description="Increases base typography scale for readability."
          checked={preferences.largeText}
          onCheckedChange={(largeText) => {
            onChange({ ...preferences, largeText });
          }}
        />
        <SwitchField
          label="High Contrast"
          description="Strengthens borders, focus outlines, and text contrast."
          checked={preferences.highContrast}
          onCheckedChange={(highContrast) => {
            onChange({ ...preferences, highContrast });
          }}
        />
        <SwitchField
          label="Reduced Motion"
          description="Disables pulsing and transition animations."
          checked={preferences.reducedMotion}
          onCheckedChange={(reducedMotion) => {
            onChange({ ...preferences, reducedMotion });
          }}
        />
      </div>
    </Card>
  );
}
