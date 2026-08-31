export interface ResetAcknowledgementProps {
  /**
   * Puts the form back, with the username the person already typed still in it.
   *
   * The recovery path for the two failures this screen cannot detect: the link
   * went to an address they no longer read, or they typed the wrong username and
   * got the same reassuring answer they would have got for the right one. Both
   * are dead ends without a way back to the field.
   */
  onSendAgain: () => void;
}
