import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ShoppingCart,
  Trash2,
  DollarSign,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Eraser,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Firebase imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  remove,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// Firebase configuration - YOU NEED TO REPLACE THESE VALUES
const firebaseConfig = {
  apiKey: "AIzaSyDiGmaCFaVPGgazd8t7OB9x3E1xtU8Naqg",
  authDomain: "zwafria-expenses.firebaseapp.com",
  databaseURL: "https://zwafria-expenses-default-rtdb.firebaseio.com",
  projectId: "zwafria-expenses",
  storageBucket: "zwafria-expenses.firebasestorage.app",
  messagingSenderId: "193097224072",
  appId: "1:193097224072:web:8f796e1d95229cdb29f43d",
  measurementId: "G-10TVESYSKY",
};


export default function RoommateExpenses() {
    const roommates = ["Aimad", "Ibrahim", "Ossama"];

  const [expenses, setExpenses] = useState([]);
  const [formData, setFormData] = useState({
    item: "",
    price: "",
    buyer: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [showClearAlert, setShowClearAlert] = useState(false);

  // Initialize Firebase
  useEffect(() => {
    try {
      // Check if Firebase config is still default
      if (firebaseConfig.apiKey === "YOUR_API_KEY_HERE") {
        setError("Please configure Firebase credentials");
        setLoading(false);
        return;
      }

      const app = initializeApp(firebaseConfig);
      const database = getDatabase(app);
      const expensesRef = ref(database, "expenses");

      // Listen for real-time updates
      onValue(
        expensesRef,
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const expensesArray = Object.keys(data).map((key) => ({
              id: key,
              ...data[key],
            }));
            setExpenses(
              expensesArray.sort((a, b) => b.timestamp - a.timestamp)
            );
          } else {
            setExpenses([]);
          }
          setLoading(false);
          setFirebaseInitialized(true);
        },
        (error) => {
          setError(`Firebase Error: ${error.message}`);
          setLoading(false);
        }
      );
    } catch (err) {
      setError(`Initialization Error: ${err.message}`);
      setLoading(false);
    }
  }, []);

  const handleSubmit = async () => {
    if (
      formData.item &&
      formData.price &&
      formData.buyer &&
      firebaseInitialized
    ) {
      try {
        const app = initializeApp(firebaseConfig);
        const database = getDatabase(app);
        const expensesRef = ref(database, "expenses");

        const newExpense = {
          item: formData.item,
          price: parseFloat(formData.price),
          buyer: formData.buyer,
          date: new Date().toLocaleDateString(),
          timestamp: Date.now(),
        };

        await push(expensesRef, newExpense);
        setFormData({ item: "", price: "", buyer: "" });
      } catch (err) {
        setError(`Error adding expense: ${err.message}`);
      }
    }
  };

  const deleteExpense = async (id) => {
    setShowDeleteAlert(false);
    try {
      const app = initializeApp(firebaseConfig);
      const database = getDatabase(app);
      const expenseRef = ref(database, `expenses/${id}`);
      await remove(expenseRef);
      setExpenseToDelete(null);
    } catch (err) {
      setError(`Error deleting expense: ${err.message}`);
    }
  };

  const clearAllExpenses = async () => {
    setShowClearAlert(false);
    try {
      const app = initializeApp(firebaseConfig);
      const database = getDatabase(app);
      const expensesRef = ref(database, "expenses");
      await remove(expensesRef);
    } catch (err) {
      setError(`Error clearing expenses: ${err.message}`);
    }
  };

  const confirmDelete = (id) => {
    setExpenseToDelete(id);
    setShowDeleteAlert(true);
  };

  const confirmClearAll = () => {
    setShowClearAlert(true);
  };

  const calculateTotal = (person) => {
    return expenses
      .filter((exp) => exp.buyer === person)
      .reduce((sum, exp) => sum + exp.price, 0)
      .toFixed(2);
  };

  const calculateGrandTotal = () => {
    return expenses.reduce((sum, exp) => sum + exp.price, 0).toFixed(2);
  };

  const calculateSettlement = () => {
    const totals = {};
    roommates.forEach((person) => {
      totals[person] = parseFloat(calculateTotal(person));
    });

    const grandTotal = parseFloat(calculateGrandTotal());
    const equalShare = grandTotal / 3;

    const settlements = {};
    roommates.forEach((person) => {
      const balance = totals[person] - equalShare;
      settlements[person] = balance;
    });

    // Find who paid most
    const maxPayer = Object.keys(totals).reduce((a, b) =>
      totals[a] > totals[b] ? a : b
    );

    return { settlements, equalShare, maxPayer, totals };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-gray-600">Connecting to Firebase...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900 flex items-center justify-center gap-3">
            <ShoppingCart className="w-10 h-10 text-indigo-600" />
            Zwafria Expenses
          </h1>
 
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {error}
              {error.includes("Please configure") && (
                <div className="mt-2 text-sm">
                  Follow the setup instructions to configure your Firebase
                  credentials.
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete this expense. This action cannot be
                undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setShowDeleteAlert(false)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteExpense(expenseToDelete)}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Clear All Confirmation Dialog */}
        <AlertDialog open={showClearAlert} onOpenChange={setShowClearAlert}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                Clear All Expenses?
              </AlertDialogTitle>
              <AlertDialogDescription>
                This will delete ALL expenses from the table. This is useful for
                starting a new week. This action cannot be undone!
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setShowClearAlert(false)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={clearAllExpenses}
                className="bg-red-600 hover:bg-red-700"
              >
                Clear All
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Add Expense Form */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Add New Purchase</CardTitle>
            <CardDescription>
              Record what you bought for the home
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item">Item/Object</Label>
                  <Input
                    id="item"
                    placeholder="e.g., Groceries, Cleaning supplies"
                    value={formData.item}
                    onChange={(e) =>
                      setFormData({ ...formData, item: e.target.value })
                    }
                    disabled={!firebaseInitialized}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price (MAD)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                    disabled={!firebaseInitialized}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="buyer">Who Bought It?</Label>
                  <Select
                    value={formData.buyer}
                    onValueChange={(value) =>
                      setFormData({ ...formData, buyer: value })
                    }
                    disabled={!firebaseInitialized}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select person" />
                    </SelectTrigger>
                    <SelectContent>
                      {roommates.map((person) => (
                        <SelectItem key={person} value={person}>
                          {person}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={handleSubmit}
                className="w-full bg-indigo-600 hover:bg-indigo-700"
                disabled={!firebaseInitialized}
              >
                Add Expense
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {roommates.map((person) => {
            const settlement = calculateSettlement();
            const balance = settlement.settlements[person];
            const isPayer = settlement.maxPayer === person;

            return (
              <Card key={person} className="shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{person}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-indigo-600">
                    {calculateTotal(person)} MAD
                  </div>
                  <p className="text-sm text-gray-500 mt-1">Total spent</p>
                  {expenses.length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      {balance > 0 ? (
                        <p className="text-sm text-green-600 font-medium">
                          Should receive: {balance.toFixed(2)} MAD
                        </p>
                      ) : balance < 0 ? (
                        <p className="text-sm text-orange-600 font-medium">
                          Should pay: {Math.abs(balance).toFixed(2)} MAD
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500 font-medium">
                          All settled ✓
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          <Card className="shadow-md bg-indigo-600 text-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                Grand Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {calculateGrandTotal()} MAD
              </div>
              <p className="text-sm text-indigo-100 mt-1">All expenses</p>
              {expenses.length > 0 && (
                <div className="mt-3 pt-3 border-t border-indigo-400">
                  <p className="text-sm">
                    Each should pay:{" "}
                    {(parseFloat(calculateGrandTotal()) / 3).toFixed(2)} MAD
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Expenses Table */}
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Purchase History</CardTitle>
                <CardDescription>
                  All recorded expenses (synced in real-time)
                </CardDescription>
              </div>
              {expenses.length > 0 && (
                <Button
                  onClick={confirmClearAll}
                  variant="destructive"
                  size="sm"
                  className="flex items-center gap-2"
                  disabled={!firebaseInitialized}
                >
                  <Eraser className="w-4 h-4" />
                  Clear All (Weekly Reset)
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {expenses.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <ShoppingCart className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <p>No expenses recorded yet. Add your first purchase above!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <div className="min-w-full">
                  <div className="bg-gray-50 border-b border-gray-200">
                    <div className="grid grid-cols-5 gap-4 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <div>Date</div>
                      <div>Item</div>
                      <div>Price (MAD)</div>
                      <div>Bought By</div>
                      <div className="text-right">Action</div>
                    </div>
                  </div>
                  <div className="bg-white divide-y divide-gray-200">
                    {expenses.map((expense) => (
                      <div
                        key={expense.id}
                        className="grid grid-cols-5 gap-4 px-6 py-4 items-center"
                      >
                        <div className="text-sm font-medium text-gray-900">
                          {expense.date}
                        </div>
                        <div className="text-sm text-gray-900">
                          {expense.item}
                        </div>
                        <div className="text-sm font-semibold text-indigo-600">
                          {expense.price.toFixed(2)} MAD
                        </div>
                        <div>
                          <span className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm">
                            {expense.buyer}
                          </span>
                        </div>
                        <div className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => confirmDelete(expense.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            disabled={!firebaseInitialized}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
