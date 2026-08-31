export interface ComplaintFormFieldsProps {
  /**
   * True once the complaint is registered.
   *
   * Registration freezes the content: everything but the staff summary becomes
   * an administrator correction from that point (UC-002 postconditions). The
   * fields render read-only rather than disappearing, because the operator still
   * needs to read what was recorded while writing their summary.
   */
  frozen?: boolean;
}
