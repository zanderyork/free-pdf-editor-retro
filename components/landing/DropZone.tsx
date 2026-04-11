'use client';

import React, { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { FolderOpen, FileText } from 'lucide-react';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DropZone() {
  const router = useRouter();
  const setPdfFile = useStore((s) => s.setPdfFile);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
    onDrop: (accepted) => {
      if (accepted.length > 0) {
        setSelectedFile(accepted[0]);
      }
    },
  });

  const handleOpen = async () => {
    if (!selectedFile) return;
    setLoading(true);
    const bytes = new Uint8Array(await selectedFile.arrayBuffer());
    setPdfFile(selectedFile, bytes);
    router.push('/editor');
  };

  return (
    <div style={{ padding: '16px 20px' }}>
      <div
        {...getRootProps()}
        className="w95-inset"
        style={{
          padding: 32,
          textAlign: 'center',
          cursor: 'pointer',
          minHeight: 180,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          background: isDragActive ? '#e8e8ff' : 'var(--w95-white)',
          transition: 'background 0.1s',
        }}
      >
        <input {...getInputProps()} />
        {selectedFile ? (
          <>
            <FileText size={48} strokeWidth={1} color="#000080" />
            <div style={{ fontSize: 14, fontWeight: 'bold' }}>{selectedFile.name}</div>
            <div style={{ color: 'var(--w95-dark)' }}>{formatSize(selectedFile.size)}</div>
          </>
        ) : (
          <>
            <FolderOpen size={48} strokeWidth={1} color="#808080" />
            <div style={{ fontSize: 14, fontWeight: 'bold' }}>
              {isDragActive ? 'Drop your PDF here...' : 'Drop a PDF here, or click to browse'}
            </div>
            <div style={{ color: 'var(--w95-dark)', fontSize: 11 }}>
              Your file never leaves this computer. No account. No payment. Forever free.
            </div>
          </>
        )}
      </div>

      {selectedFile && (
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
          <button
            className="w95-button"
            onClick={handleOpen}
            disabled={loading}
            style={{ padding: '4px 24px', fontSize: 13, fontWeight: 'bold' }}
          >
            {loading ? 'Loading...' : 'Open →'}
          </button>
        </div>
      )}
    </div>
  );
}
