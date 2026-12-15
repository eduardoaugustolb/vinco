import { Navigate } from 'react-router-dom';

import mark from '../../../../brand/mark.svg';
import { useServerConfig } from '../common';
import { Form } from './form';

export function Setup() {
  const config = useServerConfig();

  if (config.initialized) {
    return <Navigate to="/admin" />;
  }

  return (
    <div className="w-full lg:grid lg:grid-cols-2 h-dvh">
      <div className="flex items-center justify-center py-12 h-full">
        <Form />
      </div>
      <div className="hidden bg-muted lg:flex lg:items-center lg:justify-center">
        <img src={mark} alt="" className="w-2/3" />
      </div>
    </div>
  );
}

export { Setup as Component };
