import { useNavigate } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/StateViews';
import { Button } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { APP_ROUTES } from '@/lib/routes';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');
  const navigate = useNavigate();

  return (
    <div className="py-10">
      <ErrorState
        title="Route not found"
        description="The page you requested does not exist in the SAATHI 30 application shell."
        action={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              void navigate(APP_ROUTES.hub);
            }}
          >
            Go to Readiness Hub
          </Button>
        }
      />
    </div>
  );
}
