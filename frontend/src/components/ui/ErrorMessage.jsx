import { getErrorMessage } from '../../api/axios';

export default function ErrorMessage({ error }) {
  if (!error) return null;
  return <p className="error">{getErrorMessage(error)}</p>;
}