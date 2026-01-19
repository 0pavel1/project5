import { useRef } from 'react'
import styles from './UploadCard.module.css'

type UploadCardProps = {
  onFileSelected: (file: File) => void
}

const UploadCard: React.FC<UploadCardProps> = ({ onFileSelected }) => {
  const inputRef = useRef<HTMLInputElement | null>(null)

  const handleClick = () => {
    inputRef.current?.click()
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (event) => {
    const file = event.target.files?.[0]
    if (file) {
      onFileSelected(file)
      // reset so selecting same file again triggers change
      event.target.value = ''
    }
  }

  const handleDrop: React.DragEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault()
    const file = event.dataTransfer.files?.[0]
    if (file) {
      onFileSelected(file)
    }
  }

  const handleDragOver: React.DragEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault()
  }

  return (
    <div
      className={styles.wrapper}
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <div className={styles.iconCircle}>
        <span className={styles.icon}>⤴</span>
      </div>
      <div className={styles.title}>Загрузка файла</div>
      <div className={styles.subtitle}>Tap or drag &amp; drop image / video</div>
      <div className={styles.fileTypes}>
        <div className={styles.fileType}>📷 JPG, PNG</div>
        <div className={styles.fileType}>🎬 MP4, MOV</div>
      </div>
      <input
        ref={inputRef}
        className={styles.hiddenInput}
        type="file"
        accept="image/*,video/*"
        onChange={handleChange}
      />
    </div>
  )
}

export default UploadCard
