import { useRef } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus } from 'lucide-react';
import Button from './Button';

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];


export default function ImageUpload({
  onUpload,
  loading = false,
  disabled = false,
  label = 'Add image',
}) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // so the same file can be picked again later
    if (!file) return;

    // These checks only give a faster message. The backend checks again,
    // because anything in the browser can be bypassed.
    if (!TYPES.includes(file.type)) {
      toast.error('Use a JPEG, PNG or WebP image');
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error('Image must be 2 MB or smaller');
      return;
    }

    onUpload(file);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleChange}
      />
      <Button
        variant="secondary"
        size="sm"
        loading={loading}
        disabled={disabled}
        onClick={() => inputRef.current.click()}
      >
        {!loading && <ImagePlus size={14} />}
        {label}
      </Button>
    </>
  );
}