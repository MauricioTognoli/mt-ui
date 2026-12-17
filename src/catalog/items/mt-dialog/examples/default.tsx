import { Button } from "@/registry/mt-ui/mt-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/registry/mt-ui/mt-dialog";

export default function DialogDefaultExample() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Edit name</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit name</DialogTitle>
        <DialogDescription>Change the name shown on your profile.</DialogDescription>
        <div className="grid gap-2">
          <label htmlFor="dialog-example-name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="dialog-example-name"
            defaultValue="Ada Lovelace"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>
        <DialogClose asChild>
          <Button>Close</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
