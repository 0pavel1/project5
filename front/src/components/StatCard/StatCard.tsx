import styles from './StatCard.module.css'

type Props = {
  label: string
  value: string
  tag?: string
}

const StatCard: React.FC<Props> = ({ label, value, tag }) => {
  return (
    <div className={styles.card}>
      <div className={styles.label}>{label}</div>
      <div className={styles.value}>{value}</div>
      {tag && <div className={styles.tag}>{tag}</div>}
    </div>
  )
}

export default StatCard
